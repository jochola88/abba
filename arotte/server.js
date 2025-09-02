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
// const pool = require('./db');
const jwt = require('jsonwebtoken');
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
app.use(cors());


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
      const verificationLink = `http://localhost:5001/api/account/verify?token=${token}&email=${email_or_phone_no}`;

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
                media_url:null

              };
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
                badge_code:req.user.badge_code
              };
              console.log(newComment);
            //return the newly created comment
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

app.post('/api/comment/like', authenticateToken, async(req, res) => {
    // console.log(req.user);
    // console.log(req.isGuest);
    console.log('Comment like.....');
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {comment_id} = req.query;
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
    //   await client.query(
    //     'DELETE FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3',
    //     [userId, comment_id, LIKE_REACTION]
    //   );
    //   await client.query(
    //     `UPDATE comments SET likes_count = likes_count - 1 WHERE id = $1`,[comment_id]
    //   );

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
      // Commit the transaction
        await client.query('COMMIT');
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

app.post('/api/comment/unlike', authenticateToken, async(req, res) => {
    console.log(req.user);
    console.log('Comment unlike.....');
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {comment_id} = req.query;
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
        `UPDATE comments SET likes_count = likes_count - 1 WHERE id = $1`,[comment_id]
      );

      // Commit the transaction
        await client.query('COMMIT');
      return res.status(200).json({ liked: false , details: 'Unliked'});
    }else {
      // Like
    //   await client.query(
    //     'INSERT INTO comment_reactions (user_id, comment_id,reaction_type_id) VALUES ($1, $2, $3)',
    //     [userId, comment_id, LIKE_REACTION]
    //   );
    //   await client.query(
    //     `UPDATE comments SET likes_count = likes_count + 1 WHERE id = $1`,[comment_id]
    //   );
        // Commit the transaction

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

//Agree with a Comment

app.post('/api/comment/agree', authenticateToken, async(req, res) => {
    console.log('Comment agree.....');
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {comment_id} = req.query;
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
    //if the like already exists
    if (existing.rowCount > 0) {
      // Unagree
    //   await client.query(
    //     'DELETE FROM comment_reactions WHERE user_id = $1 AND comment_id = $2 AND reaction_type_id = $3',
    //     [userId, comment_id, AGREE_REACTION]
    //   );
    //   await client.query(
    //     `UPDATE comments SET agrees_count = agrees_count - 1 WHERE id = $1`,[comment_id]
    //   );

        // Commit the transaction
        await client.query('COMMIT');
      return res.status(200).json({ agreed: true, details: 'Already Agreed' });
    }else {
      // Agree
      await client.query(
        'INSERT INTO comment_reactions (user_id, comment_id,reaction_type_id) VALUES ($1, $2, $3)',
        [userId, comment_id, AGREE_REACTION]
      );
      await client.query(
        `UPDATE comments SET agrees_count = agrees_count + 1 WHERE id = $1`,[comment_id]
      );

      // Commit the transaction
        await client.query('COMMIT');
        return res.status(200).json({ agreed: true, details: 'Agreed'});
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

//Unagree a Comment

app.post('/api/comment/unagree', authenticateToken, async(req, res) => {
    console.log('Comment unagree.....');
    //user must be logged in to perform this action
    if(!req.user){
        return res.status(401).json({error: 'Unauthorized',details: 'Must be logged in to perform this action'})
    }
    let {comment_id} = req.query;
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
    //if the like already exists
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
      // Agree
    //   await client.query(
    //     'INSERT INTO comment_reactions (user_id, comment_id,reaction_type_id) VALUES ($1, $2, $3)',
    //     [userId, comment_id, AGREE_REACTION]
    //   );
    //   await client.query(
    //     `UPDATE comments SET agrees_count = agrees_count + 1 WHERE id = $1`,[comment_id]
    //   );
        // Commit the transaction
        await client.query('COMMIT');
      return res.status(200).json({ agreed: false, details:'Already Unagreed'});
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

//get the posts in the db
app.get('/posts/list', (req,res) => {
    console.log("list of posts requested");
    const lastId = parseInt(req.query.lastId);
    // const lastId = 10000;
    console.log('Last Post id is: ', lastId);

    let sql = `SELECT t1.*,t2.full_name, t3.hex_code AS badge_code FROM posts t1 INNER JOIN users t2 ON t1.user_id = t2.id LEFT JOIN badges t3 ON t2.badge_id = t3.id ORDER BY t1.id DESC LIMIT 5`;
    let sql_more = `SELECT t1.*,t2.full_name, t3.hex_code AS badge_code FROM posts t1 INNER JOIN users t2 ON t1.user_id = t2.id LEFT JOIN badges t3 ON t2.badge_id = t3.id WHERE t1.id < ${lastId} ORDER BY t1.id DESC LIMIT 5`;
    let query = null;
    if(lastId === 0){ query = sql;}
    else{query = sql_more;} 
    console.log(query);
    connection.query(query, (err, results) =>{
        if(err){
            console.log(err);
            return res.status(500).json({error: 'Database error',details: err})
        }
       
        const resp = results.rows.map((obj)=>({...obj,content:JSON.parse(obj.content), full_content:JSON.parse(obj.full_content)}));
        // console.log(resp);
        res.status(200).json({posts:resp});
    })
    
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
      const verificationLink = `http://localhost:5001/api/account/verify?token=${token}&email=${email}`;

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
app.get('/post/rwl', (req,res) => {
    const post_id = req.query.jw;
    console.log(post_id);
    let sql = `SELECT t1.*,t2.full_name FROM posts t1 INNER JOIN users t2 
                ON t1.user_id = t2.id 
                WHERE t1.id = ${post_id}`;
                
    connection.query(sql, (err, results) =>{
        if(err){
            console.log(err);
            return res.status(500).json({error: 'Database error',details: err})
        }
        const obj = results[0];
        res.status(200).json({post:{...obj,content:JSON.parse(obj.content),full_content:JSON.parse(obj.full_content)}});
    })
    
});

//get comments for a specific post
app.get('/api/:post_id/comments', authenticateToken, async (req,res) => {
    console.log("Getting comments of a specific post");
    const lastId = parseInt(req.query.lastId);
    const LIKE_CODE = 1;
    const AGREE_CODE = 2;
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
                ) AS is_agreed
                FROM comments t1 INNER JOIN users t2 
                ON t1.user_id = t2.id 
                LEFT JOIN badges t3 ON t2.badge_id = t3.id
                LEFT JOIN comment_reactions cl ON (t1.id = cl.comment_id AND cl.user_id = ${userId} AND cl.reaction_type_id = ${LIKE_CODE})
                LEFT JOIN comment_reactions ca ON (t1.id = ca.comment_id AND ca.user_id = ${userId} AND ca.reaction_type_id = ${AGREE_CODE})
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
                ) AS is_agreed 
                FROM comments t1 INNER JOIN users t2 
                ON t1.user_id = t2.id 
                LEFT JOIN badges t3 ON t2.badge_id = t3.id
                LEFT JOIN comment_reactions cl ON (t1.id = cl.comment_id AND cl.user_id = ${userId} AND cl.reaction_type_id = ${LIKE_CODE})
                LEFT JOIN comment_reactions ca ON (t1.id = ca.comment_id AND cl.user_id = ${userId} AND ca.reaction_type_id = ${AGREE_CODE})
                WHERE t1.post_id = ${post_id}
                AND t1.id < ${lastId}
                ORDER BY t1.id DESC LIMIT 7`; 
    }else {
        sql = `SELECT t1.*,t2.full_name, 
                t3.hex_code AS badge_code
                FROM comments t1 INNER JOIN users t2 
                ON t1.user_id = t2.id 
                LEFT JOIN badges t3 ON t2.badge_id = t3.id
                WHERE 
                t1.post_id = ${post_id}
                ORDER BY t1.id DESC LIMIT 7`;

    sql_more = `SELECT t1.*,t2.full_name, 
                t3.hex_code AS badge_code
                FROM comments t1 INNER JOIN users t2 
                ON t1.user_id = t2.id 
                LEFT JOIN badges t3 ON t2.badge_id = t3.id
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
        console.log("checking token");
        console.log("JWT TOKEN",token);
        req.isGuest = true;
        return next();
    }
    //return res.status(401).json({ error: 'Access denied' });
    //console.log(token);

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(401).json({ error: 'Invalid token', details:'Provide a valid token' });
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

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
