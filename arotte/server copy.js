const express = require('express');
const bcrypt = require('bcryptjs');
const cors = require('cors');
const bodyParser = require('body-parser');
const connection = require('./db');  // Import Postgresql connection pool
// const pool = require('./db');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const app = express();
let todos = [];

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true })); // Parses URL-encoded form data
app.use(cors())


// Register User
app.post('/register', async (req, res) => {
    console.log(req.body)
    const { full_name, username, email_or_phone_no, password } = req.body;

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);
    // Insert user into database
    connection.query(
        'INSERT INTO users (full_name, username, email_or_phone_no, password) VALUES (?,?,?,?)',
        [full_name, username,email_or_phone_no, hashedPassword],
        (err, results) => {
            if (err) {
                return res.status(500).json({ error: 'Database error', details: err });
            }
            console.log(results);
            res.status(201).json({ message: 'User registered successfully!' });
        }
    );
});

// Login User
app.post('/login', (req, res) => {
    const { userid, password } = req.body;
    console.log('login request...');
    console.log({userid,password});

    // Check if user exists
    connection.query(
        'SELECT * FROM users WHERE username = ? OR email_or_phone_no = ?',
        [userid,userid],
        async (err, results) => {
            // console.log(results);
            if (err || results.length === 0) {
                console.log("There was a processing error")
                return res.status(401).json({ error: 'Invalid username or password' });
            }

            const user = results[0];
            
            // Compare password
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) {
                console.log("There was a password error");
                return res.status(401).json({ error: 'Invalid username or password' });
            }

            // Generate JWT Token
            const token = jwt.sign({ id: user.id, userid: user.email_or_phone_no, username:user.username,full_name:user.full_name}, process.env.JWT_SECRET, {
                expiresIn: '1h'
            });

            res.json({ message: 'Login successful!', token, full_name:user.full_name,id:user.id});
        }
    );
});

//// Protected Route
app.post('/post/create', authenticateToken, (req, res) => {
   
    let {content} = req.body;
    if(!content) return res.status(400).json({error:'Content is required.'});
    content = JSON.stringify(content);
    
        let sql = 'INSERT INTO posts (user_id, content) VALUES (?, ?)';
        connection.query(sql, [req.user.id, content],(err, results) => {
            if (err) {
                console.log(err);
                return res.status(500).json({ error: 'Database error', details: err });
            }

            const newPost = {
                id: results.insertId,
                full_name:req.user.full_name,
                username:req.user.username,
                content,
                created_at: (new Date()).toISOString()
              };
            console.log(newPost);
            res.status(201).json(newPost);
        });
});

//// Protected Route
app.post('/comment/create', authenticateToken, (req, res) => {
   
    let {content,post_id} = req.body;
    // const post_id = req.body.post_id;
    console.log(content);
    if(!content) return res.status(400).json({error:'Content is required.'});
    content = JSON.stringify(content);
    
        let sql = 'INSERT INTO comments (user_id,post_id,content) VALUES (?, ?,?)';
        connection.query(sql, [req.user.id, post_id, content],(err, results) => {
            if (err) {
                console.log(err);
                return res.status(500).json({ error: 'Database error', details: err });
            }

            const newComment = {
                id: results.insertId,
                post_id:post_id,
                user_id:req.user.id,
                full_name:req.user.full_name,
                username:req.user.username,
                content:JSON.parse(content),
                created_at: (new Date()).toISOString()
              };
            console.log(newComment);
            res.status(201).json(newComment);
        });
});


//get the posts in the db
app.get('/posts/list', (req,res) => {
    console.log("list of posts requested");
    // let sql = 'SELECT * FROM posts ORDER BY id DESC';
    let sql = 'SELECT t1.*,t2.full_name FROM posts t1 INNER JOIN users t2 ON t1.user_id = t2.id ORDER BY t1.id DESC'
    connection.query(sql, (err, results) =>{
        if(err){
            console.log(err);
            return res.status(500).json({error: 'Database error',details: err})
        }
       
        const resp = results.map((obj)=>({...obj,content:JSON.parse(obj.content)}))
        res.status(200).json({posts:resp});
    })
    
});

//get a specific post by id
app.get('/post/rwl', (req,res) => {
    console.log("Jacob");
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
        res.status(200).json({post:{...obj,content:JSON.parse(obj.content)}});
    })
    
});

//get comments for a specific post
app.get('/api/:post_id/comments', (req,res) => {
    console.log(req);
    console.log("getting comments");
    const post_id = req.params.post_id;
    console.log(post_id);
    let sql = `SELECT t1.*,t2.full_name FROM comments t1 INNER JOIN users t2 
                ON t1.user_id = t2.id 
                WHERE t1.post_id = ${post_id}`;
                
    connection.query(sql, (err, results) =>{
        if(err){
            console.log(err);
            return res.status(500).json({error: 'Database error',details: err})
        }
        const resp = results.map((obj)=>({...obj,content:JSON.parse(obj.content)}))
        console.log(resp);
        res.status(200).json({comments:resp});
    })
    
});

// Middleware to Verify Token
function authenticateToken(req, res, next) {
    const token = req.header('Authorization')?.split(' ')[1]; // Get token from header
    if (!token) return res.status(401).json({ error: 'Access denied' });
    console.log(token);

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(401).json({ error: 'Invalid token' });
        req.user = user;
        next();
    });
}

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
