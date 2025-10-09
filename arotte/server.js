const express = require('express');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const dayjs = require('dayjs');
const crypto = require('crypto');
const cheerio = require('cheerio');
const { cloudinary } = require('./upload/cloudinary');
const bodyParser = require('body-parser');
const nodemailer = require("nodemailer");
const connection = require('./db');  // Import Postgresql connection pool
// const socket = require('./socket');
// const pool = require('./db');
const jwt = require('jsonwebtoken');
const { Server } = require("socket.io");
const http = require("http");
const Parser = require('rss-parser');
const createJSON = require('./tiptap/tiptap.js');

// For purifying the Dom before passing to Tiptap
const DOMPurify = require('dompurify');
// Using Helmet
const helmet = require('helmet');
const parser = new Parser({
    customFields:{
        item:[
            ['media:content', 'media:content', {keepArray:true}],
            ['media:thumbnail', 'media:thumbnail'],
            ['content:encodedSnippet','content:encodedSnippet']
        ]

    }
});
require('dotenv').config();

const app = express();
const server = http.createServer(app);

app.use(
  helmet.contentSecurityPolicy({
    directives: {
      defaultSrc: ["'none'"],
      imgSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
    },
  })
);
let todos = [];

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true })); // Parses URL-encoded form data
app.use(cors({
  origin: "http://localhost:3001",
  credentials: true,
}));

// =======================
// 3. Socket.IO with CORS
// =======================
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3001",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  },
});


// --- Socket.IO auth middleware ---
io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error("Unauthorized"));
  // console.log(token);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    console.log('token payload',payload)
    socket.userId = payload.id;
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
});

//Hash Map to hold connected sockets
const userSockets = new Map();

io.on("connection", (socket) => {
  const userId = String(socket.userId)
  if(!userSockets.has(userId)){
    userSockets.set(userId,new Set([socket]));
  }else{
    userSockets.get(userId).add(socket);
  }
  console.log("🔌 A user connected:", socket.id);
  
  // Example: send welcome message
  socket.emit("welcome", "Welcome to the Socket.IO server!");

  // join user-specific room for private messages
  socket.on("join", (userId) => {
    socket.join(userId);
    console.log(`User ${userId} joined their room`);
  });

   // handle chat messages
   socket.on("sendMessage", ({ senderId, recipientId, text }) => {
    io.to(recipientId).emit("receiveMessage", { senderId, text });
  });

   // Like Post
   socket.on("likePost", ({ postId, likerId, ownerId }) => {
    io.to(ownerId).emit("postLiked", { postId, likerId });
  });

  // Unlike Post
  socket.on("unlikePost", ({ postId, likerId, ownerId }) => {
    io.to(ownerId).emit("postLiked", { postId, likerId });
  });

   // Upvote Post
   socket.on("upvotePost", ({ postId, likerId, ownerId }) => {
    io.to(ownerId).emit("postLiked", { postId, likerId });
  });

  // Unpvote post
  socket.on("unupvotePost", ({ postId, likerId, ownerId }) => {
    io.to(ownerId).emit("postLiked", { postId, likerId });
  });

  // downvote Post
  socket.on("downvotePost", ({ postId, likerId, ownerId }) => {
    io.to(ownerId).emit("postLiked", { postId, likerId });
  });

  // Undownvote post
  socket.on("undownvotePost", ({ postId, likerId, ownerId }) => {
    io.to(ownerId).emit("postLiked", { postId, likerId });
  });

  // Like Comment
   socket.on("likeComment", ({ postId, likerId, ownerId }) => {
    io.to(ownerId).emit("postLiked", { postId, likerId });
  });

  //unlike comment
  socket.on("unlikeComment", ({ postId, likerId, ownerId }) => {
    io.to(ownerId).emit("postLiked", { postId, likerId });
  });

   // Agree Comment
   socket.on("agreeComment", ({ postId, likerId, ownerId }) => {
    io.to(ownerId).emit("postLiked", { postId, likerId });
  });

  //unagree comment
  socket.on("unagreeComment", ({ postId, likerId, ownerId }) => {
    io.to(ownerId).emit("postLiked", { postId, likerId });
  });

   // Disagree Comment
   socket.on("disagreeComment", ({ postId, likerId, ownerId }) => {
    io.to(ownerId).emit("postLiked", { postId, likerId });
  });

  //undisagree comment
  socket.on("undisagreeComment", ({ postId, likerId, ownerId }) => {
    io.to(ownerId).emit("postLiked", { postId, likerId });
  });

  // Example: listen for messages
  socket.on("send_message", (data) => {
    console.log("📩 Message received:", data);
    io.emit("receive_message", data); // broadcast to all
  });

  socket.on("disconnect", () => {
    console.log(" User disconnected:", socket.id);
    userSockets.get(userId).delete(socket);
  });
});



// Register User
app.post('/register', async (req, res) => {
    console.log(req.body)
    const { full_name, username, email_or_phone_no, password,dob} = req.body;
    try {
      const hashedPassword = await bcrypt.hash(password, 10);
      const badgeResult = await connection.query('SELECT id FROM badges ORDER BY RANDOM() LIMIT 1');
      const badgeId = badgeResult.rows[0].id;

      // Generate a new token
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60);// 1 hr

      const result = await connection.query('INSERT INTO users (full_name, username, email_or_phone_no, password,badge_id,verification_token,verification_expires_at,date_of_birth) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
        [full_name, username,email_or_phone_no, hashedPassword,badgeId,token,expiresAt,dob] );

        //create a verification link
      const verificationLink = `http://localhost:3001/api/account/verify?token=${token}&email=${email_or_phone_no}`;

      // Send email
      const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.PAROPO_GMAIL_ID,
      pass: process.env.PAROPO_GMAIL_PASSWORD, // 16-character App Password
    },
  });


  await transporter.sendMail({
    from: process.env.PAROPO_GMAIL_ID,
    to: email_or_phone_no,
    subject: "Verify your account",
    html: `<h2>Click below to verify:</h2><a href="${verificationLink}">Verify</a>`,
  });

      res.status(201).json({ message: 'User registered successfully!, Check your email to verify account' });
    }
    catch(err){
      console.log(err);
      return res.status(500).json({ error: 'Database error', details: err });
    }
    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);
    const badgeResult = await connection.query('SELECT id FROM badges ORDER BY RANDOM() LIMIT 1');
    const badgeId = badgeResult.rows[0].id;

    // Insert user into database
    // connection.query(
    //     'INSERT INTO users (full_name, username, email_or_phone_no, password,badge_id) VALUES ($1,$2,$3,$4,$5)',
    //     [full_name, username,email_or_phone_no, hashedPassword,badgeId],
    //     (err, results) => {
    //         if (err) {
    //             return res.status(500).json({ error: 'Database error', details: err });
    //         }
    //         console.log(results);
    //         res.status(201).json({ message: 'User registered successfully!' });
    //     }
    // );
});

// Login User
app.post('/login', (req, res) => {
    const { userid, password } = req.body;
    console.log('login request...');
    console.log({userid,password});

    // Check if user exists
    connection.query(
        'SELECT u.*,b.hex_code AS badge_code FROM users u LEFT JOIN badges b ON u.badge_id = b.id WHERE u.username = $1 OR u.email_or_phone_no = $2',
        [userid,userid],
        async (err, results) => {
            // console.log(results);
            if (err || results.rows.length === 0) {
                console.log("There was a processing error")
                return res.status(401).json({ error: 'Invalid username or password' });
            }

            const user = results.rows[0];
            console.log(user);
            
            // Compare password
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) {
                console.log("There was a password error");
                return res.status(401).json({ error: 'Invalid username or password' });
            }

            // Generate JWT Token
            const token = jwt.sign({ id: user.id, userid: user.email_or_phone_no, username:user.username,full_name:user.full_name,badge_code:user.badge_code}, process.env.JWT_SECRET, {
                expiresIn: '1h'
            });

            res.json({ message: 'Login successful!', token, full_name:user.full_name,id:user.id});
        }
    );
});

//// Protected Route
//create a new post
app.post('/post/create', authenticateToken, (req, res) => {
   
    let {content} = req.body;
    if(!content) return res.status(400).json({error:'Content is required.'});
    content = JSON.stringify(content);
    const source_type = 'user';
    
        let sql = 'INSERT INTO posts (user_id, content, full_content,source_type) VALUES ($1, $2, $3, $4) RETURNING *';
        connection.query(sql, [req.user.id, content, content, source_type],(err, results) => {
            if (err) {
                console.log(err);
                return res.status(500).json({ error: 'Database error', details: err });
            }
            
            const newPost = {
                id: results.rows[0].id,
                full_name:req.user.full_name,
                username:req.user.username,
                content:JSON.parse(content),
                full_content:JSON.parse(content),
                created_at: results.rows[0].created_at,
                photo_url:req.user.photo_url,
                badge_code:req.user.badge_code,
                media_url:null,
                is_liked:false,
                is_upvoted:false,
                is_downvoted:false,
                likes_count: 0,
                upvote_count: 0,
                downvote_count: 0,
                liked_by:[],
                upvoted_by:[],
                downvoted_by:[]

              };
            // let userSocket = userSockets.get(req.user.id).values().next().value;
            // userSocket.broadcast.emit("newPost",newPost);
            io.emit("newPost",newPost);
            console.log(newPost);
            res.status(201).json(newPost);
        });
});

// create a new comment
app.post('/comment/create', authenticateToken, async(req, res) => {
    
    let {content,post_id} = req.body;
    console.log(content);
    if(!content) return res.status(400).json({error:'Content is required.'});
    content = JSON.stringify(content);
    const client = await connection.connect();
    
    try {
        await client.query('BEGIN');

        // 1. Insert the new comment
        const insertCommentQuery = `
        INSERT INTO comments (user_id,post_id,content) VALUES ($1, $2,$3) RETURNING *;
        `;
        const commentResult = await client.query(insertCommentQuery, [req.user.id, post_id, content]);

        // 2. Increment comments_count in posts
        const updatePostQuery = `
        UPDATE posts set comments_count = comments_count + 1 WHERE id = $1;
        `;
        await client.query(updatePostQuery, [post_id]);
        

        await client.query('COMMIT');
        const newComment = {
                id: commentResult.rows[0].id,
                post_id:post_id,
                user_id:req.user.id,
                full_name:req.user.full_name,
                username:req.user.username,
                content:JSON.parse(content),
                created_at: commentResult.rows[0].created_at,
                photo_url:req.user.photo_url,
                badge_code:req.user.badge_code,
                is_liked:false,
                is_agreed:false,
                is_disagreed:false,
                likes_count: 0,
                agrees_count: 0,
                disagree_count: 0,
                liked_by:[],
                agreed_by:[],
                disagreed_by:[]
              };
              console.log(newComment);
            //return the newly created comment
        let userKey = String(req.user.id);
        if(userSockets.has(userKey)){
          const userSocket = userSockets.get(userKey).values().next().value;
          //do a socket broadcast 
          userSocket.broadcast.emit("NewComment",{comment:newComment,postId:post_id});
          // io.emit("NewComment",{comment:newComment,postId:post_id});
        }
        res.status(201).json(newComment);
        console.log('comment added successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error adding comment:', err);
    res.status(500).json({ error: 'Failed to add comment' });
  } finally {
    client.release();
  }
});

//Like a Comment
app.post('/api/comment/like/add', authenticateToken, async(req, res) => {

    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {comment_id} = req.body;
    const userId = req.user.id;
    const LIKE_REACTION = 1;
    console.log(comment_id);
    if(!comment_id) return res.status(400).json({error:'comment Id is required.'});
    comment_id = parseInt(comment_id);
    const client = await connection.connect();
    
    try {
        await client.query('BEGIN');
      
        const existing = await client.query(
      'SELECT 1 FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3',
      [userId, comment_id, LIKE_REACTION]
    );
    //if the like already exists
    if (existing.rowCount > 0) {
    //update the created at
      await client.query(
        'INSERT INTO comment_reactions (user_id, comment_id,reaction_type_id) VALUES ($1, $2, $3) ON CONFLICT ON CONSTRAINT unique_user_comment_reaction DO UPDATE SET created_at = Now()',
        [userId, comment_id, LIKE_REACTION]
      );
      // Commit the transaction
      await client.query('COMMIT');
      return res.status(200).json({ liked: true, details: 'Already Liked' });
    }else {
      // Like
      await client.query(
        'INSERT INTO comment_reactions (user_id, comment_id,reaction_type_id) VALUES ($1, $2, $3)',
        [userId, comment_id, LIKE_REACTION]
      );
      await client.query(
        `UPDATE comments SET likes_count = likes_count + 1 WHERE id = $1`,[comment_id]
      );
      let post_id = null;
      let comment = await client.query(`SELECT post_id FROM comments WHERE id = $1`, [comment_id]);
      if(comment.rowCount > 0){
        post_id = comment.rows[0].post_id;
      }else {
         await client.query('ROLLBACK');
         console.log("Comment does not exist");
         return res.status(400).json({liked:false, details:"Comment does not exist"});
      }
      // Commit the transaction
        await client.query('COMMIT');
      let userKey = String(req.user.id);
      if(userSockets.has(userKey)){
        const userSocket = userSockets.get(userKey).values().next().value;
        //do a socket broadcast 
        // userSocket.broadcast.emit("CommentLiked",{likerId:req.user.id, commentId:comment_id,postId:post_id});
        io.emit("CommentLiked",{likerId:req.user.id, commentId:comment_id,postId:post_id});
      }
      return res.status(200).json({ liked: true, details: 'Liked' });
    }
    
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error adding comment like: ', err);
    return res.status(500).json({ error: 'Failed to add a comment like',details:err });
  }
  finally{
    client.release();
  }
        
});


//Unlike a Comment

app.post('/api/comment/like/remove', authenticateToken, async(req, res) => {
    console.log(req.user);
    console.log('Comment unlike.....');
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {comment_id} = req.body;
    const userId = req.user.id;
    const LIKE_REACTION = 1;
    console.log(comment_id);
    if(!comment_id) return res.status(400).json({error:'comment Id is required.'});
    comment_id = parseInt(comment_id);
    const client = await connection.connect();
    
    try {
        await client.query('BEGIN');

        const existing = await client.query(
      'SELECT 1 FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3',
      [userId, comment_id, LIKE_REACTION]
    );
    //if the like already exists
    if (existing.rowCount > 0) {
      // Unlike
      await client.query(
        'DELETE FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3',
        [userId, comment_id, LIKE_REACTION]
      );
      await client.query(
        `UPDATE comments SET likes_count = likes_count - 1 WHERE id = $1 AND likes_count > 0`,[comment_id]
      );

      let post_id = null;
      let comment = await client.query(`SELECT post_id FROM comments WHERE id = $1`, [comment_id]);
      if(comment.rowCount > 0){
        post_id = comment.rows[0].post_id;
      }else {
         await client.query('ROLLBACK');
         console.log("Comment does not exist");
         return res.status(400).json({liked:false, details:"Comment does not exist"});
      }

      // Commit the transaction
        await client.query('COMMIT');
        let userKey = String(req.user.id);
      if(userSockets.has(userKey)){
        const userSocket = userSockets.get(userKey).values().next().value;
        //do a socket broadcast 
        // userSocket.broadcast.emit("CommentUnliked",{likerId:req.user.id, commentId:comment_id,postId:post_id});
        io.emit("CommentUnliked",{likerId:req.user.id, commentId:comment_id,postId:post_id});
      }
      return res.status(200).json({ liked: false , details: 'Unliked'});
    }else {
        await client.query('COMMIT');
        return res.status(200).json({ liked: false, details: 'Already Unliked' });

    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error adding comment like: ', err);
    return res.status(500).json({ error: 'Failed to add a comment like' });
  }
  finally{
    client.release();
  }
        
});

//Like a post
app.post('/api/post/like', authenticateToken, async(req, res) => {
 console.log('liking a post.....');
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {post_id} = req.body;
    const userId = req.user.id;
    const LIKE_REACTION = 1;
    console.log('Post ID: ', post_id);
    if(!post_id) return res.status(400).json({error:'Post Id is required.'});
    post_id = parseInt(post_id);
    const client = await connection.connect();
    
    try {
        await client.query('BEGIN');
      
        const existing = await client.query(
      'SELECT 1 FROM post_reactions WHERE user_id = $1 AND post_id = $2 AND reaction_type_id = $3',
      [userId, post_id, LIKE_REACTION]
    );
    //if the like already exists
    if (existing.rowCount > 0) {
    //update the created at
      await client.query(
        'INSERT INTO post_reactions (user_id, post_id,reaction_type_id) VALUES ($1, $2, $3) ON CONFLICT ON CONSTRAINT unique_user_post_reaction DO UPDATE SET created_at = Now()',
        [userId, post_id, LIKE_REACTION]
      );
      // Commit the transaction
      await client.query('COMMIT');
      return res.status(200).json({ like: true, status:'exists' });
    }else {
      // Like
      await client.query(
        'INSERT INTO post_reactions (user_id, post_id,reaction_type_id) VALUES ($1, $2, $3)',
        [userId, post_id, LIKE_REACTION]
      );
      await client.query(
        `UPDATE posts SET likes_count = likes_count + 1 WHERE id = $1`,[post_id]
      );
      // Commit the transaction
        await client.query('COMMIT');
        //get the client socket
        let userKey = String(req.user.id);
        if(userSockets.has(userKey)){
          const userSocket = userSockets.get(userKey).values().next().value;
          //do a socket broadcast 
          // userSocket.broadcast.emit("PostLiked",{likerId:req.user.id,postId:post_id});
          io.emit("PostLiked",{likerId:req.user.id,postId:post_id});
        }
        console.log("Post Like event has sent");
      return res.status(200).json({ like: true, status: 'inserted' });
    }
    
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error adding post like: ', err);
    return res.status(500).json({ error: 'Failed to add a post like',details:err });
  }
  finally{
    client.release();
  }
        
});


//Unlike a post

app.post('/api/post/unlike', authenticateToken, async(req, res) => {
    console.log('unliking a post....')
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {post_id} = req.body;
    const userId = req.user.id;
    const LIKE_REACTION = 1;
  
    if(!post_id) return res.status(400).json({error:'Post Id is required.'});
    post_id = parseInt(post_id);
    const client = await connection.connect();
    
    try {
        await client.query('BEGIN');

        const existing = await client.query(
      'SELECT 1 FROM post_reactions WHERE user_id = $1 AND post_id = $2 AND reaction_type_id = $3',
      [userId, post_id, LIKE_REACTION]
    );
    //if a like exists
    if (existing.rowCount > 0) {
      // Unlike
      await client.query(
        'DELETE FROM post_reactions WHERE user_id = $1 AND post_id = $2 AND reaction_type_id = $3',
        [userId, post_id, LIKE_REACTION]
      );
      await client.query(
        `UPDATE posts SET likes_count = likes_count - 1 WHERE id = $1 AND likes_count > 0`,[post_id]
      );

      // Commit the transaction
        await client.query('COMMIT');
        let userKey = String(req.user.id);
        if(userSockets.has(userKey)){
          const userSocket = userSockets.get(userKey).values().next().value;
          //do a socket broadcast 
          // userSocket.broadcast.emit("PostUnliked",{likerId:req.user.id,postId:post_id});
          io.emit("PostUnliked",{likerId:req.user.id,postId:post_id});
        }
        // io.emit("PostUnliked",{likerId:req.user.id, postId:post_id});
      return res.status(200).json({ like: false , status: 'deleted'});
    }else {
        await client.query('COMMIT');
        return res.status(200).json({ like: false, status: 'not exists ' });

    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error removing comment like: ', err);
    return res.status(500).json({ error: 'Failed to remove a post like' });
  }
  finally{
    client.release();
  }
        
});

//Add Agree for  a Comment
app.post('/api/comment/agree/add', authenticateToken, async(req, res) => {
    console.log('Comment agree.....');
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {comment_id} = req.body;
    const userId = req.user.id;
    const AGREE_REACTION = 2;
    const DISAGREE_REACTION = 3;
    console.log(comment_id);
    if(!comment_id) return res.status(400).json({error:'comment Id is required.'});
    comment_id = parseInt(comment_id);
    const client = await connection.connect();
    
    try {
        await client.query('BEGIN');

     // first check if any disagree record exists
      const disagree_exists = await client.query(
      'SELECT 1 FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3',
      [userId, comment_id, DISAGREE_REACTION]
    );
     
    // if disagree records exists, delete the record and decrement the disagree_count
    if(disagree_exists.rowCount > 0){
        const disagree_delete = await client.query(
        `DELETE FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3`,
        [userId, comment_id, DISAGREE_REACTION]
      );
        //decrement disagree_count
        const disagree_count_decrement = await client.query(
        `UPDATE comments SET disagree_count = disagree_count - 1 WHERE id = $1 AND disagree_count > 0`,[comment_id]
      );
    }

    //check if an agree record already exists
      const agree_exists = await client.query(
      `SELECT 1 FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3`,
      [userId, comment_id, AGREE_REACTION]
    );

    // if exists, just update the created_at
    if(agree_exists.rowCount > 0){
        await client.query(
          `INSERT INTO comment_reactions (user_id, comment_id,reaction_type_id) VALUES ($1, $2, $3) ON CONFLICT ON CONSTRAINT unique_user_comment_reaction DO UPDATE SET created_at = Now()`,
          [userId, comment_id, AGREE_REACTION]
        );

        // Commit the transaction
        await client.query('COMMIT');
      return res.status(200).json({ agree: true, status:'exists' });
    }else{
      // the agree record does not exist, so we got to add it
          await client.query(
          'INSERT INTO comment_reactions (user_id, comment_id,reaction_type_id) VALUES ($1, $2, $3)',
          [userId, comment_id, AGREE_REACTION]
        );

        // after adding the record, we need to increment the agrees_count by 1
        await client.query(
          `UPDATE comments SET agrees_count = agrees_count + 1 WHERE id = $1`,[comment_id]
        );

      let post_id = null;
      let comment = await client.query(`SELECT post_id FROM comments WHERE id = $1`, [comment_id]);
      if(comment.rowCount > 0){
        post_id = comment.rows[0].post_id;
      }else {
         await client.query('ROLLBACK');
         console.log("Comment does not exist");
         return res.status(400).json({liked:false, details:"Comment does not exist"});
      }

        // Commit the transaction
        await client.query('COMMIT');
      let userKey = String(req.user.id);
      if(userSockets.has(userKey)){
        const userSocket = userSockets.get(userKey).values().next().value;
        //do a socket broadcast 
        // userSocket.broadcast.emit("CommentAgreed",{likerId:req.user.id, commentId:comment_id,postId:post_id});
        io.emit("CommentAgreed",{likerId:req.user.id, commentId:comment_id,postId:post_id});
      }
      return res.status(200).json({ agree: true, status:'inserted' });
    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error adding comment agree: ', err);
    return res.status(500).json({ error: 'Failed to add a comment agree' });
  }
  finally{
    client.release();
  }
        
});


//Remove comment agree
app.post('/api/comment/agree/remove', authenticateToken, async(req, res) => {
    console.log('Comment unagree.....');
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {comment_id} = req.body;
    const userId = req.user.id;
    const AGREE_REACTION = 2;
    console.log(comment_id);
    if(!comment_id) return res.status(400).json({error:'comment Id is required.'});
    comment_id = parseInt(comment_id);
    const client = await connection.connect();
    
    try {
        await client.query('BEGIN');

        const existing = await client.query(
      'SELECT 1 FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3',
      [userId, comment_id, AGREE_REACTION]
    );
    //if the Agree exists
    if (existing.rowCount > 0) {
      // Delete the agree
      await client.query(
        'DELETE FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3',
        [userId, comment_id, AGREE_REACTION]
      );
      await client.query(
        `UPDATE comments SET agrees_count = agrees_count - 1 WHERE agrees_count > 0 AND id = $1`,[comment_id]
      );

      let post_id = null;
      let comment = await client.query(`SELECT post_id FROM comments WHERE id = $1`, [comment_id]);
      if(comment.rowCount > 0){
        post_id = comment.rows[0].post_id;
      }else {
         await client.query('ROLLBACK');
         console.log("Comment does not exist");
         return res.status(400).json({liked:false, details:"Comment does not exist"});
      }
      // Commit the transaction
        await client.query('COMMIT');
        let userKey = String(req.user.id);
      if(userSockets.has(userKey)){
        const userSocket = userSockets.get(userKey).values().next().value;
        //do a socket broadcast 
        // userSocket.broadcast.emit("CommentAgreeRemoved",{likerId:req.user.id, commentId:comment_id,postId:post_id});
        io.emit("CommentAgreeRemoved",{likerId:req.user.id, commentId:comment_id,postId:post_id});
      }
      return res.status(200).json({ agree: false, status:'deleted' });
    }else {
        // Commit the transaction
        await client.query('COMMIT');
      return res.status(200).json({ agree: false, status:'not exists'});
    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error removing comment agree: ', err);
   return res.status(500).json({ error: 'Failed to remove comment agree' });
  }
  finally{
    client.release();
  }
        
});
//Add Disagree for  a Comment
app.post('/api/comment/disagree/add', authenticateToken, async(req, res) => {
    console.log('Comment disagree.....');
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {comment_id} = req.body;
    const userId = req.user.id;
    const AGREE_REACTION = 2;
    const DISAGREE_REACTION = 3;
    console.log(comment_id);
    if(!comment_id) return res.status(400).json({error:'comment Id is required.'});
    comment_id = parseInt(comment_id);
    const client = await connection.connect();
    
    try {
        await client.query('BEGIN');

     // first check if any agree record exists
      const agree_exists = await client.query(
      'SELECT 1 FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3',
      [userId, comment_id, AGREE_REACTION]
    );
     
    // if agree records exists, delete the record and decrement the agrees_count
    if(agree_exists.rowCount > 0){
        const agree_delete = await client.query(
        `DELETE FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3`,
        [userId, comment_id, AGREE_REACTION]
      );
        //decrement agree_count
        const agree_count_decrement = await client.query(
        `UPDATE comments SET agrees_count = agrees_count - 1 WHERE id = $1 AND agrees_count > 0`,[comment_id]
      );
    }

    //check if an disagree record already exists
      const disagree_exists = await client.query(
      `SELECT 1 FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3`,
      [userId, comment_id, DISAGREE_REACTION]
    );

    // if exists, just update the created_at
    if(disagree_exists.rowCount > 0){
        await client.query(
          `INSERT INTO comment_reactions (user_id, comment_id,reaction_type_id) VALUES ($1, $2, $3) ON CONFLICT ON CONSTRAINT unique_user_comment_reaction DO UPDATE SET created_at = Now()`,
          [userId, comment_id, DISAGREE_REACTION]
        );

        // Commit the transaction
        await client.query('COMMIT');
      return res.status(200).json({ disagree: true, status:'exists' });
    }else{
      // the disagree record does not exist, so we got to add it
          await client.query(
          'INSERT INTO comment_reactions (user_id, comment_id,reaction_type_id) VALUES ($1, $2, $3)',
          [userId, comment_id, DISAGREE_REACTION]
        );

        // after adding the record, we need to increment the disagree_count by 1
        await client.query(
          `UPDATE comments SET disagree_count = disagree_count + 1 WHERE id = $1`,[comment_id]
        );

      let post_id = null;
      let comment = await client.query(`SELECT post_id FROM comments WHERE id = $1`, [comment_id]);
      if(comment.rowCount > 0){
        post_id = comment.rows[0].post_id;
      }else {
         await client.query('ROLLBACK');
         console.log("Comment does not exist");
         return res.status(400).json({liked:false, details:"Comment does not exist"});
      }
        // Commit the transaction
        await client.query('COMMIT');
      let userKey = String(req.user.id);
      if(userSockets.has(userKey)){
        const userSocket = userSockets.get(userKey).values().next().value;
        //do a socket broadcast 
        // userSocket.broadcast.emit("CommentDisagreed",{likerId:req.user.id, commentId:comment_id,postId:post_id});
        io.emit("CommentDisagreed",{likerId:req.user.id, commentId:comment_id,postId:post_id});
      }
      return res.status(200).json({ disagree: true, status:'inserted' });
    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error adding comment disagree: ', err);
    return res.status(500).json({ error: 'Failed to add a comment disagree' });
  }
  finally{
    client.release();
  }
        
});

//Remove comment disagree
app.post('/api/comment/disagree/remove', authenticateToken, async(req, res) => {
    console.log('Comment unagree.....');
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {comment_id} = req.body;
    const userId = req.user.id;
    const DISAGREE_REACTION = 3;
    console.log(comment_id);
    if(!comment_id) return res.status(400).json({error:'comment Id is required.'});
    comment_id = parseInt(comment_id);
    const client = await connection.connect();
    
    try {
        await client.query('BEGIN');

        const existing = await client.query(
      'SELECT 1 FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3',
      [userId, comment_id, DISAGREE_REACTION]
    );
    //if the Disagree exists
    if (existing.rowCount > 0) {
      // Delete the disagree
      await client.query(
        'DELETE FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3',
        [userId, comment_id, DISAGREE_REACTION]
      );
      await client.query(
        `UPDATE comments SET disagree_count = disagree_count - 1 WHERE disagree_count > 0 AND id = $1`,[comment_id]
      );

      let post_id = null;
      let comment = await client.query(`SELECT post_id FROM comments WHERE id = $1`, [comment_id]);
      if(comment.rowCount > 0){
        post_id = comment.rows[0].post_id;
      }else {
         await client.query('ROLLBACK');
         console.log("Comment does not exist");
         return res.status(400).json({liked:false, details:"Comment does not exist"});
      }
      // Commit the transaction
        await client.query('COMMIT');
        let userKey = String(req.user.id);
      if(userSockets.has(userKey)){
        const userSocket = userSockets.get(userKey).values().next().value;
        //do a socket broadcast 
        // userSocket.broadcast.emit("CommentDisagreeRemoved",{likerId:req.user.id, commentId:comment_id,postId:post_id});
        io.emit("CommentDisagreeRemoved",{likerId:req.user.id, commentId:comment_id,postId:post_id});
      }
      return res.status(200).json({ disagree: false, status:'deleted' });
    }else {
        // Commit the transaction
        await client.query('COMMIT');
      return res.status(200).json({ disagree: false, status:'not exists'});
    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error removing comment disagree: ', err);
   return res.status(500).json({ error: 'Failed to remove comment disagree' });
  }
  finally{
    client.release();
  }
        
});


//Add upvote for a post
app.post('/api/post/upvote/add', authenticateToken, async(req, res) => {
    
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {post_id} = req.body;
    const userId = req.user.id;
    const UPVOTE_REACTION = 4;
    const DOWNVOTE_REACTION = 5;
    
    if(!post_id) return res.status(400).json({error:'Post Id is required.'});
    post_id = parseInt(post_id);
    const client = await connection.connect();
    
    try {
        await client.query('BEGIN');

     // first check if any downvote record exists
      const downvote_exists = await client.query(
      'SELECT 1 FROM post_reactions WHERE user_id = $1 AND post_id = $2 AND reaction_type_id = $3',
      [userId, post_id, DOWNVOTE_REACTION]
    );
     
    // if downvote records exists, delete the record and decrement the downvote_count
    if(downvote_exists.rowCount > 0){
        const downvote_delete = await client.query(
        `DELETE FROM post_reactions WHERE user_id = $1 AND post_id = $2 AND reaction_type_id = $3`,
        [userId, post_id, DOWNVOTE_REACTION]
      );
        //decrement downvote_count
        const downvote_count_decrement = await client.query(
        `UPDATE posts SET downvote_count = downvote_count - 1 WHERE id = $1 AND downvote_count > 0`,[post_id]
      );
    }

    //check if an upvote record already exists
      const upvote_exists = await client.query(
      `SELECT 1 FROM post_reactions WHERE user_id = $1 AND post_id = $2 AND reaction_type_id = $3`,
      [userId, post_id, UPVOTE_REACTION]
    );

    // if exists, just update the created_at
    if(upvote_exists.rowCount > 0){
        await client.query(
          `INSERT INTO post_reactions (user_id, post_id,reaction_type_id) VALUES ($1, $2, $3) ON CONFLICT ON CONSTRAINT unique_user_post_reaction DO UPDATE SET created_at = Now()`,
          [userId, post_id, UPVOTE_REACTION]
        );

        // Commit the transaction
        await client.query('COMMIT');
      return res.status(200).json({ upvote: true, status:'exists' });
    }else{
      // the upvote record does not exist, so we got to add it
          await client.query(
          'INSERT INTO post_reactions (user_id, post_id,reaction_type_id) VALUES ($1, $2, $3)',
          [userId, post_id, UPVOTE_REACTION]
        );

        // after adding the record, we need to increment the upvote_count by 1
        await client.query(
          `UPDATE posts SET upvote_count = upvote_count + 1 WHERE id = $1`,[post_id]
        );

        // Commit the transaction
        await client.query('COMMIT');
        let userKey = String(req.user.id);
        if(userSockets.has(userKey)){
          const userSocket = userSockets.get(userKey).values().next().value;
          //do a socket broadcast 
          // userSocket.broadcast.emit("PostUpvoted",{likerId:req.user.id,postId:post_id});
          io.emit("PostUpvoted",{likerId:req.user.id,postId:post_id});
        }
      return res.status(200).json({ upvote: true, status:'inserted' });
    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error adding post upvote: ', err);
    return res.status(500).json({ error: 'Failed to add a post upvote' });
  }
  finally{
    client.release();
  }
        
});


//Remove post upvote
app.post('/api/post/upvote/remove', authenticateToken, async(req, res) => {
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {post_id} = req.body;
    const userId = req.user.id;
    const UPVOTE_REACTION = 4;
    
    if(!post_id) return res.status(400).json({error:'Post Id is required.'});
    post_id = parseInt(post_id);
    const client = await connection.connect();
    
    try {
        await client.query('BEGIN');

        const existing = await client.query(
      'SELECT 1 FROM post_reactions WHERE user_id = $1 AND post_id = $2 AND reaction_type_id = $3',
      [userId, post_id, UPVOTE_REACTION]
    );
    //if the upvote exists
    if (existing.rowCount > 0) {
      // Delete the upvote
      await client.query(
        'DELETE FROM post_reactions WHERE user_id = $1 AND post_id = $2 AND reaction_type_id = $3',
        [userId, post_id, UPVOTE_REACTION]
      );
      await client.query(
        `UPDATE posts SET upvote_count = upvote_count - 1 WHERE upvote_count > 0  AND id = $1`,[post_id]
      );
      // Commit the transaction
        await client.query('COMMIT');
        let userKey = String(req.user.id);
        if(userSockets.has(userKey)){
          const userSocket = userSockets.get(userKey).values().next().value;
          //do a socket broadcast 
          // userSocket.broadcast.emit("PostUpvoteRemoved",{likerId:req.user.id,postId:post_id});
          io.emit("PostUpvoteRemoved",{likerId:req.user.id,postId:post_id});
        }
      return res.status(200).json({ upvote: false, status:'deleted' });
    }else {
        // Commit the transaction
        await client.query('COMMIT');
      return res.status(200).json({ upvote: false, status:'not exists'});
    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error removing post upvote: ', err);
   return res.status(500).json({ error: 'Failed to remove post upvote' });
  }
  finally{
    client.release();
  }
        
});
//Add downvote for  a post
app.post('/api/post/downvote/add', authenticateToken, async(req, res) => {
   
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {post_id} = req.body;
    const userId = req.user.id;
    const UPVOTE_REACTION = 4;
    const DOWNVOTE_REACTION = 5;
   
    if(!post_id) return res.status(400).json({error:'Post Id is required.'});
    post_id = parseInt(post_id);
    const client = await connection.connect();
    
    try {
        await client.query('BEGIN');

     // first check if any upvote record exists
      const upvote_exists = await client.query(
      'SELECT 1 FROM post_reactions WHERE user_id = $1 AND post_id = $2 AND reaction_type_id = $3',
      [userId, post_id, UPVOTE_REACTION]
    );
     
    // if upvote record exists, delete the record and decrement the upvote_count
    if(upvote_exists.rowCount > 0){
        const upvote_delete = await client.query(
        `DELETE FROM post_reactions WHERE user_id = $1 AND post_id = $2 AND reaction_type_id = $3`,
        [userId, post_id, UPVOTE_REACTION]
      );
        //decrement upvote_count
        const upvote_count_decrement = await client.query(
        `UPDATE posts SET upvote_count = upvote_count - 1 WHERE id = $1 AND upvote_count > 0`,[post_id]
      );
    }

    //check if an downvote record already exists
      const downvote_exists = await client.query(
      `SELECT 1 FROM post_reactions WHERE user_id = $1 AND post_id = $2 AND reaction_type_id = $3`,
      [userId, post_id, DOWNVOTE_REACTION]
    );

    // if exists, just update the created_at
    if(downvote_exists.rowCount > 0){
        await client.query(
          `INSERT INTO post_reactions (user_id, post_id,reaction_type_id) VALUES ($1, $2, $3) ON CONFLICT ON CONSTRAINT unique_user_post_reaction DO UPDATE SET created_at = Now()`,
          [userId, post_id, DOWNVOTE_REACTION]
        );

        // Commit the transaction
        await client.query('COMMIT');
      return res.status(200).json({ downvote: true, status:'exists' });
    }else{
      // the downvote record does not exist, so we got to add it
          await client.query(
          'INSERT INTO post_reactions (user_id, post_id,reaction_type_id) VALUES ($1, $2, $3)',
          [userId, post_id, DOWNVOTE_REACTION]
        );

        // after adding the record, we need to increment the disagree_count by 1
        await client.query(
          `UPDATE posts SET downvote_count = downvote_count + 1 WHERE id = $1`,[post_id]
        );

        // Commit the transaction
        await client.query('COMMIT');
        let userKey = String(req.user.id);
        if(userSockets.has(userKey)){
          const userSocket = userSockets.get(userKey).values().next().value;
          //do a socket broadcast 
          // userSocket.broadcast.emit("PostDownvoted",{likerId:req.user.id,postId:post_id});
          io.emit("PostDownvoted",{likerId:req.user.id,postId:post_id});
        }
      return res.status(200).json({ downvote: true, status:'inserted' });
    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error adding post downvote: ', err);
    return res.status(500).json({ error: 'Failed to add a post downvote' });
  }
  finally{
    client.release();
  }
        
});

//Remove post downvote
app.post('/api/post/downvote/remove', authenticateToken, async(req, res) => {

    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {post_id} = req.body;
    const userId = req.user.id;
    const DOWNVOTE_REACTION = 5;
   
    if(!post_id) return res.status(400).json({error:'Post Id is required.'});
    post_id = parseInt(post_id);
    const client = await connection.connect();
    
    try {
        await client.query('BEGIN');

        const existing = await client.query(
      'SELECT 1 FROM post_reactions WHERE user_id = $1 AND post_id = $2 AND reaction_type_id = $3',
      [userId, post_id, DOWNVOTE_REACTION]
    );
    //if the Downvote  exists
    if (existing.rowCount > 0) {
      // Delete the downvote
      await client.query(
        'DELETE FROM post_reactions WHERE user_id = $1 AND post_id = $2 AND reaction_type_id = $3',
        [userId, post_id, DOWNVOTE_REACTION]
      );
      await client.query(
        `UPDATE posts SET downvote_count = downvote_count - 1 WHERE downvote_count > 0 AND id = $1`,[post_id]
      );
      // Commit the transaction
        await client.query('COMMIT');
        let userKey = String(req.user.id);
        if(userSockets.has(userKey)){
          const userSocket = userSockets.get(userKey).values().next().value;
          //do a socket broadcast 
          // userSocket.broadcast.emit("PostDownvoteRemoved",{likerId:req.user.id,postId:post_id});
          io.emit("PostDownvoteRemoved",{likerId:req.user.id,postId:post_id});
        }
      return res.status(200).json({ downvote: false, status:'deleted' });
    }else {
        // Commit the transaction
        await client.query('COMMIT');
      return res.status(200).json({ downvote: false, status:'not exists'});
    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error removing post downvote: ', err);
   return res.status(500).json({ error: 'Failed to remove post downvote' });
  }
  finally{
    client.release();
  }
        
});


//Unagree a Comment
app.post('/api/comment/unagree', authenticateToken, async(req, res) => {
    console.log('Comment unagree.....');
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {comment_id} = req.body;
    const userId = req.user.id;
    const AGREE_REACTION = 2;
    console.log(comment_id);
    if(!comment_id) return res.status(400).json({error:'comment Id is required.'});
    comment_id = parseInt(comment_id);
    const client = await connection.connect();
    
    try {
        await client.query('BEGIN');

        const existing = await client.query(
      'SELECT 1 FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3',
      [userId, comment_id, AGREE_REACTION]
    );
    //if the agree already exists
    if (existing.rowCount > 0) {
      // Unagree
      await client.query(
        'DELETE FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3',
        [userId, comment_id, AGREE_REACTION]
      );
      await client.query(
        `UPDATE comments SET agrees_count = agrees_count - 1 WHERE id = $1`,[comment_id]
      );
      // Commit the transaction
        await client.query('COMMIT');
      return res.status(200).json({ agreed: false, details: 'Unagreed' });
    }else {
        // Commit the transaction
        await client.query('COMMIT');
      return res.status(200).json({ agreed: false, details:'Already Unagreed'});
    }
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error adding comment agree: ', err);
   return res.status(500).json({ error: 'Failed to add a comment agree' });
  }
  finally{
    client.release();
  }
        
});

//get the posts in the db
app.get('/posts/list', authenticateToken, async(req,res) => {
    let isLoggedIn = false;
    if(req.user){
      isLoggedIn = true;
    }

    console.log("list of posts requested");
    let lastId = parseInt(req.query?.lastId);
    if(lastId < 0){ lastId = 0}
    // const lastId = 10000;
    let sql = null, sql_more = null;
    console.log('Last Post id is: ', lastId);
    if(!isLoggedIn){
    sql = `SELECT t1.*,t2.full_name, t3.hex_code AS badge_code, NULL AS is_liked, NULL AS is_upvoted, NULL AS is_downvoted,
    COALESCE(q1.liked_by,'[]'::json) AS liked_by,
    COALESCE(q2.upvoted_by,'[]'::json) AS upvoted_by,
    COALESCE(q3.downvoted_by,'[]'::json) AS downvoted_by
              FROM posts t1 INNER JOIN users t2 ON t1.user_id = t2.id LEFT JOIN badges t3 ON t2.badge_id = t3.id 
              LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS liked_by FROM post_reactions 
                WHERE reaction_type_id=1
                group by post_id)q1 ON t1.id = q1.post_id
              LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS upvoted_by FROM post_reactions 
                WHERE reaction_type_id=4
                group by post_id)q2 ON t1.id = q2.post_id
              LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS downvoted_by FROM post_reactions 
              WHERE reaction_type_id=5
              group by post_id)q3 ON t1.id = q3.post_id
              ORDER BY t1.id DESC LIMIT 5`;
    



    sql_more = `SELECT t1.*,t2.full_name, t3.hex_code AS badge_code, NULL AS is_liked, NULL AS is_upvoted, NULL AS is_downvoted,
                COALESCE(q1.liked_by,'[]'::json) AS liked_by,
                COALESCE(q2.upvoted_by,'[]'::json) AS upvoted_by,
                COALESCE(q3.downvoted_by,'[]'::json) AS downvoted_by
                    FROM posts t1 INNER JOIN users t2 ON t1.user_id = t2.id LEFT JOIN badges t3 ON t2.badge_id = t3.id
                    LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS liked_by FROM post_reactions 
                    WHERE reaction_type_id=1
                    group by post_id)q1 ON t1.id = q1.post_id
                  LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS upvoted_by FROM post_reactions 
                    WHERE reaction_type_id=4
                    group by post_id)q2 ON t1.id = q2.post_id
                  LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS downvoted_by FROM post_reactions 
                  WHERE reaction_type_id=5
                  group by post_id)q3 ON t1.id = q3.post_id
                        WHERE t1.id < $1 
                        ORDER BY t1.id DESC LIMIT 5`;
    }else{
      console.log("User is logged in... get posts...");
        sql = `SELECT t1.*,t2.full_name, t3.hex_code AS badge_code, 
          ( CASE WHEN q1.id IS NOT NULL THEN 1 ELSE 0 END ) AS is_liked,
          ( CASE WHEN q2.id IS NOT NULL THEN 1 ELSE 0 END ) AS is_upvoted,
          ( CASE WHEN q3.id IS NOT NULL THEN 1 ELSE 0 END ) AS is_downvoted,
           COALESCE(q4.liked_by,'[]'::json) AS liked_by,
            COALESCE(q5.upvoted_by,'[]'::json) AS upvoted_by,
            COALESCE(q6.downvoted_by,'[]'::json) AS downvoted_by
              FROM posts t1 INNER JOIN users t2 ON t1.user_id = t2.id LEFT JOIN badges t3 ON t2.badge_id = t3.id
              LEFT JOIN (SELECT pr1.*, rt1.reaction FROM post_reactions pr1 INNER JOIN reaction_types rt1 ON pr1.reaction_type_id = rt1.id AND rt1.reaction = 'like' )q1
              ON t1.id = q1.post_id AND q1.user_id = $1
              LEFT JOIN (SELECT pr2.*, rt2.reaction FROM post_reactions pr2 INNER JOIN reaction_types rt2 ON pr2.reaction_type_id = rt2.id AND rt2.reaction = 'upvote' )q2
              ON t1.id = q2.post_id AND q2.user_id = $2
              LEFT JOIN (SELECT pr3.*, rt3.reaction FROM post_reactions pr3 INNER JOIN reaction_types rt3 ON pr3.reaction_type_id = rt3.id AND rt3.reaction = 'downvote' )q3
              ON t1.id = q3.post_id AND q3.user_id = $3
              LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS liked_by FROM post_reactions 
                WHERE reaction_type_id=1
                group by post_id)q4 ON t1.id = q4.post_id
              LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS upvoted_by FROM post_reactions 
                WHERE reaction_type_id=4
                group by post_id)q5 ON t1.id = q5.post_id
              LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS downvoted_by FROM post_reactions 
              WHERE reaction_type_id=5
              group by post_id)q6 ON t1.id = q6.post_id
              ORDER BY t1.id DESC LIMIT 5`;

        sql_more = `SELECT t1.*,t2.full_name, t3.hex_code AS badge_code, 
          ( CASE WHEN q1.id IS NOT NULL THEN 1 ELSE 0 END ) AS is_liked,
          ( CASE WHEN q2.id IS NOT NULL THEN 1 ELSE 0 END ) AS is_upvoted,
          ( CASE WHEN q3.id IS NOT NULL THEN 1 ELSE 0 END ) AS is_downvoted,
           COALESCE(q4.liked_by,'[]'::json) AS liked_by,
            COALESCE(q5.upvoted_by,'[]'::json) AS upvoted_by,
            COALESCE(q6.downvoted_by,'[]'::json) AS downvoted_by
          FROM posts t1 INNER JOIN users t2 ON t1.user_id = t2.id LEFT JOIN badges t3 ON t2.badge_id = t3.id
          LEFT JOIN (SELECT pr1.*, rt1.reaction FROM post_reactions pr1 INNER JOIN reaction_types rt1 ON pr1.reaction_type_id = rt1.id AND rt1.reaction = 'like' )q1
              ON t1.id = q1.post_id AND q1.user_id = $1
              LEFT JOIN (SELECT pr2.*, rt2.reaction FROM post_reactions pr2 INNER JOIN reaction_types rt2 ON pr2.reaction_type_id = rt2.id AND rt2.reaction = 'upvote' )q2
              ON t1.id = q2.post_id AND q2.user_id = $2
              LEFT JOIN (SELECT pr3.*, rt3.reaction FROM post_reactions pr3 INNER JOIN reaction_types rt3 ON pr3.reaction_type_id = rt3.id AND rt3.reaction = 'downvote' )q3
              ON t1.id = q3.post_id AND q3.user_id = $3
              LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS liked_by FROM post_reactions 
                WHERE reaction_type_id=1
                group by post_id)q4 ON t1.id = q4.post_id
              LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS upvoted_by FROM post_reactions 
                WHERE reaction_type_id=4
                group by post_id)q5 ON t1.id = q5.post_id
              LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS downvoted_by FROM post_reactions 
              WHERE reaction_type_id=5
              group by post_id)q6 ON t1.id = q6.post_id
          WHERE t1.id < $4
          ORDER BY t1.id DESC LIMIT 5`;
    }
    let query = null;
    if(lastId === 0){ query = sql;}
    else{query = sql_more;} 
    try{
    //if user is not logged in and last id = 0
    let results = null;
    if(!isLoggedIn && lastId === 0){
        results = await connection.query(query);
    }
    else if(!isLoggedIn && lastId > 0){
      results = await connection.query(query, [lastId]);
    }
    else if(isLoggedIn && lastId == 0){
      results = await connection.query(query, [req.user.id, req.user.id, req.user.id]);
    }else{
      results = await connection.query(query, [req.user.id, req.user.id, req.user.id, lastId]);
    }
    // connection.query(query, (err, results) =>{
    //     if(err){
    //         console.log(err);
    //         return res.status(500).json({error: 'Database error',details: err})
    //     }
       
      const resp = results.rows.map((obj)=>({...obj,content:JSON.parse(obj.content), full_content:JSON.parse(obj.full_content)}));
      // console.log(resp);
      res.status(200).json({posts:resp});
    // })
  }catch(err){
    console.log("Database error getting posts...");
    console.error(err);
    return res.status(500).json({error:'Database error',details:err});
  }
    
});


//check if the username exists in the db
app.get('/api/user/exists', async (req,res) => {
    console.log("Check if user exists");
    const username = req.query.q;
    const query =  'SELECT 1 FROM users WHERE username = $1 LIMIT 1';
    try{
      const result = await connection.query(query,[username]);
      if(result.rowCount > 0){
        return res.json({exists: true});
      }else{
        return res.json({exists: false}); 
      }
    }catch(err){
      console.error(err);
      return res.status(500).json({error:'Database error'});

    }
});

//check if the email exists in the db
app.get('/api/email/exists', async (req,res) => {
    console.log("Check if email exists");
    const email = req.query.q;
    const query =  'SELECT 1 FROM users WHERE email_or_phone_no = $1 LIMIT 1';
    try{
      const result = await connection.query(query,[email]);
      if(result.rowCount > 0){
        return res.json({exists: true});
      }else{
        return res.json({exists: false}); 
      }
    }catch(err){
      console.error(err);
      return res.status(500).json({error:'Database error'});

    }
});

//Verify registered email
app.get('/api/auth/verify', async (req,res) => {
    console.log("verify registered email");
    const { token, email } = req.query;
    const query =  'SELECT * FROM users WHERE email_or_phone_no = $1 AND verification_token = $2';
    try{
      const result = await connection.query(query,[email, token]);
      if(result.rowCount === 0)
        return res.status(400).json({error: "Invalid token", reason:"invalid"});
      const now = new Date();
      if(now > result.rows[0].verification_expires_at){
        return res.status(400).json({error: "Token expired",reason:"expired"});
      }
      const update_query = "UPDATE users SET is_verified=true, verification_token=NULL,verification_expires_at=NULL WHERE email_or_phone_no=$1";
      await connection.query(update_query,[email]);
      res.json({message:"Account verified successfully"});
    }catch(err){
      console.error(err);
      return res.status(500).json({error:'Database error'});

    }
});

//Resend verification email
app.post('/api/auth/resend-verification', async (req,res) => {
    console.log("Resend verification email");
    const { email } = req.body;
    const query =  'SELECT * FROM users WHERE email_or_phone_no = $1';
    try{
      const user = await connection.query(query,[email]);
      if(user.rowCount === 0)
        return res.status(400).json({error: "User not found"});
      
      if(user.rows[0].is_verified){
        return res.status(400).json({error: "User already verified"});
      }
      // Generate a new token
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60);// 1 hr
      
      const update_query = "UPDATE users SET verification_token=$1,verification_expires_at=$2 WHERE email=$3";
      await connection.query(update_query,[token, expiresAt, email]);
      //create a verification link
      const verificationLink = `http://localhost:3001/api/account/verify?token=${token}&email=${email}`;

      // Send email
      const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.PAROPO_GMAIL_ID,
        pass: process.env.PAROPO_GMAIL_PASSWORD, // 16-character App Password
      },
    });


  await transporter.sendMail({
    from: process.env.PAROPO_GMAIL_ID,
    to: email,
    subject: "Verify your account",
    html: `<h2>Click below to verify:</h2><a href="${verificationLink}">Verify</a>`,
  });
      // await sendEmail(email, "Verify your Account", `Click here: ${verificationLink}`);
  res.json({message:"Verification email resent"});
    }catch(err){
      console.error(err);
      return res.status(500).json({error:'Database error'});

    }
});

//get a specific post by id
app.get('/post/rwl', authenticateToken, async (req,res) => {
  console.log("post id is: ",req.query.jw);
  let isLoggedIn = false;
    if(req.user){
      isLoggedIn = true;
    }
    const post_id = req.query.jw;
    console.log(post_id);
    let sql = null;
    if(!isLoggedIn){
      sql = `SELECT t1.*,t2.full_name, t3.hex_code AS badge_code, NULL AS is_liked, NULL AS is_upvoted, NULL AS is_downvoted,
                COALESCE(q1.liked_by,'[]'::json) AS liked_by,
                COALESCE(q2.upvoted_by,'[]'::json) AS upvoted_by,
                COALESCE(q3.downvoted_by,'[]'::json) AS downvoted_by
                FROM posts t1 INNER JOIN users t2 ON t1.user_id = t2.id LEFT JOIN badges t3 ON t2.badge_id = t3.id 
                LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS liked_by FROM post_reactions 
                WHERE reaction_type_id=1
                group by post_id)q1 ON t1.id = q1.post_id
              LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS upvoted_by FROM post_reactions 
                WHERE reaction_type_id=4
                group by post_id)q2 ON t1.id = q2.post_id
              LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS downvoted_by FROM post_reactions 
              WHERE reaction_type_id=5
              group by post_id)q3 ON t1.id = q3.post_id
                WHERE t1.id = $1`;
      }else{
          sql = `SELECT t1.*,t2.full_name, t3.hex_code AS badge_code, 
            ( CASE WHEN q1.id IS NOT NULL THEN 1 ELSE 0 END ) AS is_liked,
            ( CASE WHEN q2.id IS NOT NULL THEN 1 ELSE 0 END ) AS is_upvoted,
            ( CASE WHEN q3.id IS NOT NULL THEN 1 ELSE 0 END ) AS is_downvoted,
            COALESCE(q4.liked_by,'[]'::json) AS liked_by,
            COALESCE(q5.upvoted_by,'[]'::json) AS upvoted_by,
            COALESCE(q6.downvoted_by,'[]'::json) AS downvoted_by
            FROM posts t1 INNER JOIN users t2 ON t1.user_id = t2.id LEFT JOIN badges t3 ON t2.badge_id = t3.id
            LEFT JOIN (SELECT pr1.*, rt1.reaction FROM post_reactions pr1 INNER JOIN reaction_types rt1 ON pr1.reaction_type_id = rt1.id AND rt1.reaction = 'like' )q1
            ON t1.id = q1.post_id AND q1.user_id = $1
            LEFT JOIN (SELECT pr2.*, rt2.reaction FROM post_reactions pr2 INNER JOIN reaction_types rt2 ON pr2.reaction_type_id = rt2.id AND rt2.reaction = 'upvote' )q2
            ON t1.id = q2.post_id AND q2.user_id = $2
            LEFT JOIN (SELECT pr3.*, rt3.reaction FROM post_reactions pr3 INNER JOIN reaction_types rt3 ON pr3.reaction_type_id = rt3.id AND rt3.reaction = 'downvote' )q3
            ON t1.id = q3.post_id AND q3.user_id = $3
            LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS liked_by FROM post_reactions 
            WHERE reaction_type_id=1
            group by post_id)q4 ON t1.id = q4.post_id
            LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS upvoted_by FROM post_reactions 
            WHERE reaction_type_id=4
            group by post_id)q5 ON t1.id = q5.post_id
            LEFT JOIN (SELECT post_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS downvoted_by FROM post_reactions 
            WHERE reaction_type_id=5
            group by post_id)q6 ON t1.id = q6.post_id
            WHERE t1.id = $4`;
      }
  
    // let sql = `SELECT t1.*,t2.full_name FROM posts t1 INNER JOIN users t2 
    //             ON t1.user_id = t2.id 
    //             WHERE t1.id = ${post_id}`;
    
      try{
        let result = null
        if(isLoggedIn){
        result = await connection.query(sql, [req.user.id, req.user.id, req.user.id, post_id]);
        }else{
          result = await connection.query(sql, [post_id]);
        }
        if(result.rowCount > 0){
          const obj = result.rows[0];
          return res.status(200).json({post:{...obj,content:JSON.parse(obj.content),full_content:JSON.parse(obj.full_content)}});
        }
        else{
          return res.status(400).json({error:'Bad request', details:'Post does not exist'});
        }
      }catch(error){
        console.log(error);
        return res.status(500).json({error:'Database error', details: error});
    }   
    // connection.query(sql, (err, results) =>{
    //     if(err){
    //         console.log(err);
    //         return res.status(500).json({error: 'Database error',details: err})
    //     }
    //     const obj = results[0];
    //     res.status(200).json({post:{...obj,content:JSON.parse(obj.content),full_content:JSON.parse(obj.full_content)}});
    // })
    
});

//get comments for a specific post
app.get('/api/:post_id/comments', authenticateToken, async (req,res) => {
    console.log("Getting comments of a specific post");
    const lastId = parseInt(req.query.lastId);
    const LIKE_CODE = 1;
    const AGREE_CODE = 2;
    const DISAGREE_CODE = 3;
    let sql = null, sql_more = null;
    console.log("getting comments");
    const post_id = req.params.post_id;
    console.log(post_id);
    console.log(lastId);
    if(req.user) {
    const userId = req.user.id;
    sql = `SELECT t1.*,t2.full_name, 
                t3.hex_code AS badge_code,
                (CASE 
                    WHEN cl.user_id IS NOT NULL THEN true
                    ELSE false
                END 
                ) AS is_liked,  
                 (CASE 
                    WHEN ca.user_id IS NOT NULL THEN true
                    ELSE false
                END 
                ) AS is_agreed,
                (CASE 
                  WHEN cd.user_id IS NOT NULL THEN true
                  ELSE false
              END 
              ) AS is_disagreed,
                COALESCE(q1.liked_by,'[]'::json) AS liked_by,
                COALESCE(q2.agreed_by,'[]'::json) AS agreed_by,
                COALESCE(q3.disagreed_by,'[]'::json) AS disagreed_by
                FROM comments t1 INNER JOIN users t2 
                ON t1.user_id = t2.id 
                LEFT JOIN badges t3 ON t2.badge_id = t3.id
                LEFT JOIN comment_reactions cl ON (t1.id = cl.comment_id AND cl.user_id = ${userId} AND cl.reaction_type_id = ${LIKE_CODE})
                LEFT JOIN comment_reactions ca ON (t1.id = ca.comment_id AND ca.user_id = ${userId} AND ca.reaction_type_id = ${AGREE_CODE})
                LEFT JOIN comment_reactions cd ON (t1.id = cd.comment_id AND cd.user_id = ${userId} AND cd.reaction_type_id = ${DISAGREE_CODE})
                LEFT JOIN (SELECT comment_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS liked_by FROM comment_reactions 
                WHERE reaction_type_id=1
                group by comment_id)q1 ON t1.id = q1.comment_id
                LEFT JOIN (SELECT comment_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS agreed_by FROM comment_reactions 
                WHERE reaction_type_id=2
                group by comment_id)q2 ON t1.id = q2.comment_id
                LEFT JOIN (SELECT comment_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS disagreed_by FROM comment_reactions 
                WHERE reaction_type_id=3
                group by comment_id)q3 ON t1.id = q3.comment_id
                WHERE 
                t1.post_id = ${post_id}
                ORDER BY t1.id DESC LIMIT 7`;

    sql_more = `SELECT t1.*,t2.full_name, 
                t3.hex_code AS badge_code,
                (CASE 
                    WHEN cl.user_id IS NOT NULL THEN true
                    ELSE false
                END 
                ) AS is_liked,  
                 (CASE 
                    WHEN ca.user_id IS NOT NULL THEN true
                    ELSE false
                END 
                ) AS is_agreed,
                (CASE 
                  WHEN cd.user_id IS NOT NULL THEN true
                  ELSE false
              END 
              ) AS is_disagreed,
                COALESCE(q1.liked_by,'[]'::json) AS liked_by,
                COALESCE(q2.agreed_by,'[]'::json) AS agreed_by,
                COALESCE(q3.disagreed_by,'[]'::json) AS disagreed_by
                FROM comments t1 INNER JOIN users t2 
                ON t1.user_id = t2.id 
                LEFT JOIN badges t3 ON t2.badge_id = t3.id
                LEFT JOIN comment_reactions cl ON (t1.id = cl.comment_id AND cl.user_id = ${userId} AND cl.reaction_type_id = ${LIKE_CODE})
                LEFT JOIN comment_reactions ca ON (t1.id = ca.comment_id AND cl.user_id = ${userId} AND ca.reaction_type_id = ${AGREE_CODE})
                LEFT JOIN comment_reactions cd ON (t1.id = cd.comment_id AND cl.user_id = ${userId} AND cd.reaction_type_id = ${DISAGREE_CODE})
                LEFT JOIN (SELECT comment_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS liked_by FROM comment_reactions 
                WHERE reaction_type_id=1
                group by comment_id)q1 ON t1.id = q1.comment_id
                LEFT JOIN (SELECT comment_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS agreed_by FROM comment_reactions 
                WHERE reaction_type_id=2
                group by comment_id)q2 ON t1.id = q2.comment_id
                LEFT JOIN (SELECT comment_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS disagreed_by FROM comment_reactions 
                WHERE reaction_type_id=3
                group by comment_id)q3 ON t1.id = q3.comment_id
                WHERE t1.post_id = ${post_id}
                AND t1.id < ${lastId}
                ORDER BY t1.id DESC LIMIT 7`; 
    }else {
        sql = `SELECT t1.*,t2.full_name, 
                t3.hex_code AS badge_code,
                NULL AS is_liked,  
                NULL AS is_agreed,
                NULL AS is_disagreed,
                COALESCE(q1.liked_by,'[]'::json) AS liked_by,
                COALESCE(q2.agreed_by,'[]'::json) AS agreed_by,
                COALESCE(q3.disagreed_by,'[]'::json) AS disagreed_by
                FROM comments t1 INNER JOIN users t2 
                ON t1.user_id = t2.id 
                LEFT JOIN badges t3 ON t2.badge_id = t3.id
                LEFT JOIN (SELECT comment_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS liked_by FROM comment_reactions 
                WHERE reaction_type_id=1
                group by comment_id)q1 ON t1.id = q1.comment_id
                LEFT JOIN (SELECT comment_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS agreed_by FROM comment_reactions 
                WHERE reaction_type_id=2
                group by comment_id)q2 ON t1.id = q2.comment_id
                LEFT JOIN (SELECT comment_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS disagreed_by FROM comment_reactions 
                WHERE reaction_type_id=3
                group by comment_id)q3 ON t1.id = q3.comment_id
                WHERE 
                t1.post_id = ${post_id}
                ORDER BY t1.id DESC LIMIT 7`;

    sql_more = `SELECT t1.*,t2.full_name, 
                t3.hex_code AS badge_code,
                NULL AS is_liked,  
                NULL AS is_agreed,
                NULL AS is_disagreed,
                COALESCE(q1.liked_by,'[]'::json) AS liked_by,
                COALESCE(q2.agreed_by,'[]'::json) AS agreed_by,
                COALESCE(q3.disagreed_by,'[]'::json) AS disagreed_by
                FROM comments t1 INNER JOIN users t2 
                ON t1.user_id = t2.id 
                LEFT JOIN badges t3 ON t2.badge_id = t3.id
                LEFT JOIN (SELECT comment_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS liked_by FROM comment_reactions 
                WHERE reaction_type_id=1
                group by comment_id)q1 ON t1.id = q1.comment_id
                LEFT JOIN (SELECT comment_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS agreed_by FROM comment_reactions 
                WHERE reaction_type_id=2
                group by comment_id)q2 ON t1.id = q2.comment_id
                LEFT JOIN (SELECT comment_id,COALESCE(JSON_AGG(DISTINCT user_id), '[]') AS disagreed_by FROM comment_reactions 
                WHERE reaction_type_id=3
                group by comment_id)q3 ON t1.id = q3.comment_id
                WHERE t1.post_id = ${post_id}
                AND t1.id < ${lastId}
                ORDER BY t1.id DESC LIMIT 7`;
    }

    let query = null;
    if(lastId === 0){ query = sql;}
    else{
        query = sql_more;
    }  

    try {
        const commentsList = await connection.query(query);
        const resp = commentsList.rows.map((obj)=>({...obj,content:JSON.parse(obj.content)}))
        res.status(200).json({comments:resp});

    }catch(err){
        console.log(err);
        return res.status(500).json({error: 'Database error', details: err});
    }
});


// Middleware to Verify Token
function authenticateToken(req, res, next) {
    const token = req.header('Authorization')?.split(' ')[1]; // Get token from header
    if (!token){
        req.isGuest = true;
        return next();
    }
    //return res.status(401).json({ error: 'Access denied' });
    //console.log(token);

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(401).json({ error: 'Invalid token', details:'Invalid token' });
        req.user = user;
        next();
    });
}

// Upload route
// app.post('/api/upload', upload.single('image'), (req, res) => {
//   if (!req.file || !req.file.path) {
//     return res.status(400).json({ error: 'No file uploaded' });
//   }

//   res.status(200).json({
//     message: 'Upload successful',
//     url: req.file.path,
//     public_id: req.file.filename,
//   });
// });

app.post('/api/sign-upload', (req, res) => {
  const { public_id, folder } = req.body;
  const timestamp = Math.floor(Date.now() / 1000);

  const paramsToSign = {
    timestamp,
    folder,
    public_id,
  };

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    process.env.CLOUDINARY_API_SECRET
  );

  const signedData = {
    timestamp,
    signature,
    apiKey: process.env.CLOUDINARY_API_KEY,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  };
  console.log(signedData);
  res.json(signedData);
});

const UG_FEEDS = [
//   'https://www.monitor.co.ug/feeds/rss/news.xml',     // Daily Monitor
//   'https://nilepost.co.ug/feed/',                     // Nile Post
//   'https://chimpreports.com/feed/',                   // Chimp Reports
//   'https://www.watchdoguganda.com/feed',
  'https://www.independent.co.ug/feed/'               // The Independent
// 'https://exclusive.co.ug/feed/'
// 'https://www.pulse.ug/rss',
    // 'https://www.thewiseentrepreneur.co.ug/feed/',
];

app.get('/uganda-news', async (req, res) => {
  try {
    let dirtyHtml = '';
    let cleanHtml = '';
    let fullContentHTML = '';
    let fullContentHTMLClean = '';
    let mediaURL = '';
    const allFeeds = await Promise.all(
      UG_FEEDS.map(async (url) => {
        try { 
            
          const feed = await parser.parseURL(url);
          return feed.items.map(item => {
            dirtyHtml = item.content;
            // console.log(dirtyHtml);
            cleanHtml = DOMPurify.sanitize(dirtyHtml);
            fullContentHTML = item['content:encoded'] || item.content;
            fullContentHTMLClean = DOMPurify.sanitize(fullContentHTML);
            // console.log('Dirty HTML....');
            // console.log(dirtyHtml);

            // console.log('Clean HTML....');
            // console.log(cleanHtml);
            mediaURL = extractImageURLFromFeed(item);
            // console.log('Checking the media content url',item['media:content']?.[0]?.$?.url);
            
            // const editor = createEditor();
            // editor.commands.setContent(cleanHtml);
            // console.log('JSON content');
            // console.log(JSON.stringify(editor.getJSON(), null, 2));
            // editor.destroy();
            const jsonFeed = createJSON(cleanHtml);
            // console.log(JSON.stringify(jsonFeed, null, 2))
            return {
            title: item.title,
            link: item.link,
            source: feed.title,
            pubDate: item.pubDate,
            contentSnippet: item.contentSnippet,
            content: item.content,
            guid:item.guid,
            summary:item.summary,
            full_content:fullContentHTML,
            media_content:item['media:content'],
            media_thumbnail:item['media:thumbnail'],
            media_url:mediaURL
            }
          });
        } catch (err) {
          console.error(`Error parsing ${url}`, err.message);
          return [];
        }
      })
    );

    //insert feed posts
app.get('/feed-news', async (req, res) => {
    // const feed_url = 'https://www.watchdoguganda.com/feed';
    //const feed_url = 'https://exclusive.co.ug/feed/';
    const feed_url = 'https://www.independent.co.ug/feed/'; 
    // const feed_url = 'https://www.pulse.ug/rss';
    try{
    await fetchAndStoreRSS(feed_url);
    res.status(200).json({success:'Feed processed successuflly'});
    }catch(error){
        res.status(500).json({error:'Error while processing feed',details:error});
    }
}
    );

    // Flatten and sort by date
    const aggregated = allFeeds.flat().sort((a, b) =>
      new Date(b.pubDate) - new Date(a.pubDate)
    );

    res.json(aggregated);
  } catch (err) {
    console.error('Error aggregating feeds:', err);
    res.status(500).json({ error: 'Failed to fetch news feeds' });
  }
});

// Fetches a feed and stores it a website
async function fetchAndStoreRSS(feed_url) {
    const feed = await parser.parseURL(feed_url);
    let cleanHtml = '';
    let tiptapJsonContent = '';
    let tiptapJsonFullContent = '';
    let feed_source = feed.title; // the feed source e.g "The Independent"
    let user_id = 35;
    let feed_content = null;
    let full_content = null;
    let fullContentHTML = '';
    let fullContentHTMLClean = '';
    let media_url = '';
  for (const item of feed.items) {
    const { title, link, pubDate, contentSnippet, content } = item;
    cleanHtml = DOMPurify.sanitize(content);
    fullContentHTML = item['content:encoded'] || item.content;
    fullContentHTMLClean = DOMPurify.sanitize(fullContentHTML);
    media_url = extractImageURLFromFeed(item);
    // console.log('Clean HTML...');
    // console.log(cleanHtml);
    tiptapJsonContent = createJSON(cleanHtml);
    tiptapJsonFullContent = createJSON(fullContentHTMLClean);
    // console.log('Tiptap JSON Content...');
    // console.log(tiptapJsonContent);
    const pub_date = dayjs(pubDate).format('YYYY-MM-DD HH:mm:ss');
    const hashInput = `${link}-${pubDate}`;
    const feed_base62_id = urlToBase62(hashInput);
    const source_type = 'rss';
    feed_content = JSON.stringify({title:'', doc:tiptapJsonContent});
    full_content = JSON.stringify({title:'', doc:tiptapJsonFullContent});
    

    try {
      await connection.query(
        `INSERT INTO posts (user_id, content, source_type, title, source, post_url, content_snippet, post_guid, created_at, full_content, media_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (post_guid) DO NOTHING`,
        [ user_id, feed_content, source_type, title, feed_source, link, contentSnippet, feed_base62_id, pub_date, full_content, media_url ]
      );
    } catch (err) {
      console.error('Feed insert error:', err.message);
    }
  }
}

//convert a Hexadecimal string to Base62 encoded string
function hexToBase62(hex) {
  const base62chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let num = BigInt('0x' + hex); // Convert hex to BigInt
  let base62 = '';

  if (num === 0n) return '0';

  while (num > 0n) {
    const remainder = num % 62n;
    base62 = base62chars[Number(remainder)] + base62;
    num = num / 62n;
  }

  return base62;
}
//  COnvert a regular string to a Base62 encoded string
function urlToBase62(input_string) {
  const hash = crypto.createHash('sha256').update(input_string).digest('hex'); // SHA-256 in hex
  return hexToBase62(hash);
}

//Extract an image url from the feed content
async function extractImagesFromFeed(feedUrl) {
  const feed = await parser.parseURL(feedUrl);
  const results = [];

  feed.items.forEach(item => {
    let imageUrl = null;

    // 1. Check <enclosure>
    if (item.enclosure && item.enclosure.type?.startsWith('image')) {
      imageUrl = item.enclosure.url;
      console.log('item.enclosure....',imageUrl);
    }

    // 2. Check <media:content> or <media:thumbnail>
    if (!imageUrl && item['media:content']?.[0]?.$?.url) {
      imageUrl = item['media:content']?.[0]?.$?.url;
      console.log('Does media content have data......');
    }

    if (!imageUrl && item['media:thumbnail']?.$?.url) {
      imageUrl = item['media:thumbnail'].$.url;
    }

    // 3. Parse HTML from description or content:encoded
    if (!imageUrl && item.content) {
      const $ = cheerio.load(item.content);
      const img = $('img').first().attr('src');
      if (img) imageUrl = img;
    }

    if (!imageUrl && item.contentSnippet) {
      const $ = cheerio.load(item.contentSnippet);
      const img = $('img').first().attr('src');
      if (img) imageUrl = img;
    }

    results.push({
      title: item.title,
      link: item.link,
      image: imageUrl,
    });
  });

  return results;
}

//Extract an image url from the feed item
function extractImageURLFromFeed(item) {

    let imageUrl = null;

    // 1. Check <enclosure>
    if (item.enclosure && item.enclosure.type?.startsWith('image')) {
      imageUrl = item.enclosure.url;
    }
    

    // 2. Check <media:content> or <media:thumbnail>
    if (!imageUrl && item['media:content']?.[0]?.$?.url) {
    //   imageUrl = item['media:content'].$.url;
    imageUrl = item['media:content']?.[0]?.$?.url;
    }

    if (!imageUrl && item['media:thumbnail']?.$?.url) {
      imageUrl = item['media:thumbnail'].$.url;
    }


    // 3. Parse HTML from description or content:encoded
    if (!imageUrl && item.content) {
      const $ = cheerio.load(item.content);
      const img = $('img').first().attr('src');
      if (img) imageUrl = img;
    }
  
    //item.contentSnippet
    if (!imageUrl && item['content:encoded']) {
      const content_encoded = item['content:encoded'];
      const $ = cheerio.load(content_encoded);
      const img = $('img').first().attr('src');
      if (img) imageUrl = img;
      console.log('fourth url stage');
    }

  return imageUrl;
}

//Follow a user
app.post("api/follow", authenticateToken, async (req, res) => {

  //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
  const { followerId, followeeId } = req.body;

  if (followerId === followeeId) {
    return res.status(400).json({ error:'Bad request' , details: "You cannot follow yourself" });
  }

  try {
    await connection.query(
      "INSERT INTO follows (follower_id, followee_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [followerId, followeeId]
    );
    res.json({ status:'followed', details: "Followed successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error:'Database error', details: "Error following user" });
  }
});

//Uunfollow a user
app.delete("/api/unfollow",authenticateToken, async (req, res) => {
  //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
  const { followerId, followeeId } = req.body;

  try {
    await connection.query(
      "DELETE FROM follows WHERE follower_id = $1 AND followee_id = $2",
      [followerId, followeeId]
    );
    res.json({ status:'unfollowed', details: "Unfollowed successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error:'Database error', details: "Error unfollowing user" });
  }
});

//get followers of a user
app.get("api/followers/:userId", authenticateToken, async (req, res) => {
  //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
  try {
    const result = await connection.query(
      `SELECT u.id, u.username 
       FROM follows f 
       JOIN users u ON f.follower_id = u.id 
       WHERE f.followee_id = $1`,
      [req.params.userId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error:'Database error', details: "Error fetching followers" });
  }
});

//get who a user follows
app.get("api/following/:userId", authenticateToken, async (req, res) => {
  if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
  try {
    const result = await db.query(
      `SELECT u.id, u.username 
       FROM follows f 
       JOIN users u ON f.followee_id = u.id 
       WHERE f.follower_id = $1`,
      [req.params.userId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error:'Database error', details: "Error fetching following list" });
  }
});

//paginated get of all user notifications
app.get("api/v1/paginate/notifications/:userId",authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    // use query params ?limit=20&offset=0 (safe defaults)
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const offset = parseInt(req.query.offset) || 0;

    const result = await connection.query(
      `SELECT * FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    res.json({
      items: result.rows,
      meta: { limit, offset, count: result.rows.length }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error:'Database error', details: "Error fetching notifications" });
  }
});

// Get all notifications for a user
app.get("api/v1/notifications/:userId", authenticateToken, async (req, res) => {
  if(!req.user){
    return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
}
  try {
    const { userId } = req.params;
    const result = await connection.query(
      "SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC",
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching notifications");
    res.status(500).json({ error:'Database error', details: "Error fetching notifications" });
  }
});

// Mark a notification as read
app.put("api/v1/notifications/:id/read", authenticateToken, async (req, res) => {
  if(!req.user){
    return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
}
  try {
    const { id } = req.params;
    const result = await connection.query(
      "UPDATE notifications SET is_read = true WHERE id = $1 RETURNING *",
      [id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error:'Database error', details: "Error flagging notification as read" });
  }
});

// Create a new notification
app.post("api/v1/notifications", authenticateToken, async (req, res) => {
  if(!req.user){
    return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
}
  try {
    const { userId, title, message } = req.body;
    const result = await connection.query(
      "INSERT INTO notifications (user_id, title, message) VALUES ($1, $2, $3) RETURNING *",
      [userId, title, message]
    );
    const notification = result.rows[0];

    // Emit to real-time client
    io.to(userId).emit("notification", notification);

    res.status(201).json(notification);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error:'Database error', details: "Error creating new notification" });
  }
});

//count user's unread notifications
app.get("api/v1/notifications/:userId/unread-count", authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await connection.query(
      `SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = false`,
      [userId]
    );
    res.json({ unread: parseInt(result.rows[0].count, 10) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error:'Database error', details: "Error fetching unread count" });
  }
});

app.get('/api/reverse-geocode', async (req, res) => {
  const { lat, lon } = req.query;
  console.log(lat, lon);

  if (!lat || !lon) return res.status(400).send({ error: 'Missing lat or lon' });

  try {
     console.log('call nominatim');
      const response = await axios.get('https://nominatim.openstreetmap.org/reverse', {
          params: {
              format: 'json',
              lat,
              lon,
              addressdetails: 1
          },
          headers: {
              'User-Agent': 'MyAppName/1.0'
          }
      });
      console.log(response.data);
      res.json(response.data);
  } catch (err) {
      res.status(500).json({ error: 'Failed to fetch location' });
  }
});

const port = process.env.PORT || 3000;
server.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});





