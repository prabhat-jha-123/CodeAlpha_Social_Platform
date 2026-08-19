require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '..', 'public')));

// Session Authentication Setup
app.use(session({
    secret: process.env.SESSION_SECRET || 'fallback_secret',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 1000 * 60 * 60 * 24 } // 1 day
}));

// --- AUTHENTICATION APIs ---
app.post('/api/auth/register', async (req, res) => {
    const { username, email, password, course, year } = req.body;
    try {
        const existingUser = db.prepare('SELECT * FROM users WHERE email = ? OR username = ?').get(email, username);
        if (existingUser) return res.status(400).json({ error: 'Username or email already exists!' });

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const stmt = db.prepare(`INSERT INTO users (username, email, password_hash, course, year) VALUES (?, ?, ?, ?, ?)`);
        const info = stmt.run(username, email, hashedPassword, course, year);

        req.session.userId = info.lastInsertRowid;
        res.json({ message: 'Registration successful!', userId: info.lastInsertRowid });
    } catch (error) {
        res.status(500).json({ error: 'Server error during registration' });
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
        if (!user) return res.status(400).json({ error: 'Invalid email or password' });

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) return res.status(400).json({ error: 'Invalid email or password' });

        req.session.userId = user.id;
        res.json({ message: 'Login successful!', username: user.username });
    } catch (error) {
        res.status(500).json({ error: 'Server error during login' });
    }
});

app.post('/api/auth/logout', (req, res) => {
    req.session.destroy();
    res.json({ message: 'Logged out successfully' });
});

app.get('/api/auth/me', (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });
    const user = db.prepare('SELECT id, username, email, course, year, bio FROM users WHERE id = ?').get(req.session.userId);
    res.json(user);
});

// --- POSTS APIs ---
app.post('/api/posts', (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Unauthorized' });
    const { content, category, is_anonymous, is_help_needed } = req.body;
    
    try {
        const stmt = db.prepare(`INSERT INTO posts (user_id, content, category, is_anonymous, is_help_needed) VALUES (?, ?, ?, ?, ?)`);
        const info = stmt.run(req.session.userId, content, category || 'Discussion', is_anonymous ? 1 : 0, is_help_needed ? 1 : 0);
        res.json({ message: 'Post created successfully!', postId: info.lastInsertRowid });
    } catch (error) {
        res.status(500).json({ error: 'Failed to create post' });
    }
});

app.get('/api/posts', (req, res) => {
    try {
        const userId = req.session.userId || 0;
        const posts = db.prepare(`
            SELECT 
                posts.*, 
                users.username, 
                users.course,
                (SELECT COUNT(*) FROM likes WHERE likes.post_id = posts.id) as like_count,
                (SELECT COUNT(*) FROM comments WHERE comments.post_id = posts.id) as comment_count,
                EXISTS(SELECT 1 FROM likes WHERE likes.post_id = posts.id AND likes.user_id = @userId) as user_liked,
                EXISTS(SELECT 1 FROM follows WHERE follower_id = @userId AND following_id = posts.user_id) as is_following,
                (posts.user_id = @userId) as is_own_post
            FROM posts 
            JOIN users ON posts.user_id = users.id 
            ORDER BY posts.created_at DESC
        `).all({ userId });
        res.json(posts);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch posts' });
    }
});

// --- DELETE POST API ---
app.delete('/api/posts/:id', (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Unauthorized' });
    
    try {
        // Pehle check karo ki kya yeh post ishi user ki hai
        const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
        
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }
        
        if (post.user_id !== req.session.userId) {
            return res.status(403).json({ error: 'You can only delete your own posts' });
        }

        // Post delete karo (Cascade on delete ki wajah se uske likes/comments khud delete ho jayenge)
        db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
        res.json({ message: 'Post deleted successfully' });
    } catch (error) {
        console.error("Delete Post Error:", error);
        res.status(500).json({ error: 'Failed to delete post' });
    }
});

// --- LIKES API ---
app.post('/api/posts/:id/like', (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Unauthorized' });
    try {
        const existingLike = db.prepare('SELECT * FROM likes WHERE user_id = ? AND post_id = ?').get(req.session.userId, req.params.id);
        if (existingLike) {
            db.prepare('DELETE FROM likes WHERE user_id = ? AND post_id = ?').run(req.session.userId, req.params.id);
            res.json({ message: 'Unliked', liked: false });
        } else {
            db.prepare('INSERT INTO likes (user_id, post_id) VALUES (?, ?)').run(req.session.userId, req.params.id);
            res.json({ message: 'Liked', liked: true });
        }
    } catch (error) {
        res.status(500).json({ error: 'Like failed' });
    }
});

// --- COMMENTS APIs ---
app.post('/api/posts/:id/comments', (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Unauthorized' });
    try {
        db.prepare('INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)').run(req.params.id, req.session.userId, req.body.content);
        res.json({ message: 'Comment added successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Comment failed' });
    }
});

app.get('/api/posts/:id/comments', (req, res) => {
    try {
        const comments = db.prepare(`
            SELECT comments.*, users.username FROM comments 
            JOIN users ON comments.user_id = users.id 
            WHERE comments.post_id = ? ORDER BY comments.created_at ASC
        `).all(req.params.id);
        res.json(comments);
    } catch (error) {
        res.status(500).json({ error: 'Fetch comments failed' });
    }
});

// --- FOLLOW API ---
app.post('/api/users/:id/follow', (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Unauthorized' });
    const followerId = req.session.userId;
    const followingId = req.params.id;
    if (followerId == followingId) return res.status(400).json({ error: "Cannot follow yourself" });

    try {
        const existingFollow = db.prepare('SELECT * FROM follows WHERE follower_id = ? AND following_id = ?').get(followerId, followingId);
        if (existingFollow) {
            db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?').run(followerId, followingId);
            res.json({ message: 'Unfollowed', is_following: false });
        } else {
            db.prepare('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)').run(followerId, followingId);
            res.json({ message: 'Followed', is_following: true });
        }
    } catch (error) {
        res.status(500).json({ error: 'Follow failed' });
    }
});

// --- API Health Check ---
app.get('/api/health', (req, res) => {
    res.json({ status: 'success', message: 'CampusLoop API is running smoothly!' });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});