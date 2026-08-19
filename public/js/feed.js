document.addEventListener('DOMContentLoaded', async () => {
    // UI Elements
    const userGreeting = document.getElementById('user-greeting');
    const displayUsername = document.getElementById('display-username');
    const displayCourse = document.getElementById('display-course');
    const logoutBtn = document.getElementById('logout-btn');
    const postsContainer = document.getElementById('posts-container');
    const searchInput = document.querySelector('.search-bar input'); 
    const trendingList = document.querySelector('.trending-list'); // Selected trending list
    
    // Avatar Elements
    const navAvatar = document.getElementById('nav-avatar-initial');
    const widgetAvatar = document.getElementById('widget-avatar-initial');
    const createPostAvatar = document.getElementById('create-post-avatar');

    let currentUser = null;
    let allPosts = []; 

    // 1. Fetch current logged-in user data
    try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) { window.location.href = '/'; return; }
        
        currentUser = await res.json();
        const initial = currentUser.username.charAt(0).toUpperCase();
        
        userGreeting.textContent = currentUser.username;
        displayUsername.textContent = currentUser.username;
        displayCourse.textContent = `${currentUser.course || 'Student'} • ${currentUser.year || 'N/A'}`;
        
        navAvatar.textContent = initial;
        widgetAvatar.textContent = initial;
        createPostAvatar.textContent = initial;

    } catch (err) {
        console.error("Error fetching user data:", err);
    }

    // 2. Handle Logout
    logoutBtn.addEventListener('click', async () => {
        try {
            const res = await fetch('/api/auth/logout', { method: 'POST' });
            if (res.ok) window.location.href = '/';
        } catch (err) { console.error("Logout failed:", err); }
    });

    // 3. Fetch Posts from Backend
    async function loadPosts() {
        try {
            const res = await fetch('/api/posts');
            if (!res.ok) throw new Error("Backend connection failed");
            
            allPosts = await res.json(); 
            
            // If there's text in the search bar, keep it filtered after reload
            if (searchInput && searchInput.value.trim() !== '') {
                triggerSearch(searchInput.value);
            } else {
                renderPosts(allPosts); 
            }
        } catch (err) {
            console.error("Failed to load posts:", err);
            postsContainer.innerHTML = '<div style="color: red; text-align: center; padding: 20px;">Error loading campus feed.</div>';
        }
    }

    // 4. Render Posts to the Screen 
    function renderPosts(postsToRender) {
        postsContainer.innerHTML = ''; 
        
        if (postsToRender.length === 0) {
            postsContainer.innerHTML = '<div style="text-align: center; padding: 40px; color: var(--text-muted); background: var(--card-bg); border-radius: var(--border-radius); border: 1px solid var(--border-color);">No posts found matching your criteria.</div>';
            return;
        }

        postsToRender.forEach(post => {
            const authorName = post.is_anonymous ? 'Anonymous' : post.username;
            const authorInitial = authorName.charAt(0).toUpperCase();
            const authorCourse = post.is_anonymous ? 'Student' : (post.course || 'Student');
            
            let badges = `<span class="badge-category">${post.category}</span>`;
            if (post.is_help_needed) badges += `<span class="badge-help">🆘 Help Needed</span>`;

            const likeClass = post.user_liked ? 'liked' : '';
            const likeIcon = post.user_liked ? '❤️' : '🤍';

            let followBtnHTML = '';
            if (!post.is_own_post && !post.is_anonymous) {
                const followText = post.is_following ? 'Following' : '+ Follow';
                const followClass = post.is_following ? 'following' : '';
                followBtnHTML = `• <button class="follow-btn ${followClass}" data-userid="${post.user_id}">${followText}</button>`;
            }

            let deleteBtnHTML = '';
            if (post.is_own_post) {
                deleteBtnHTML = `<button class="delete-post-btn" data-postid="${post.id}" title="Delete Post">🗑️</button>`;
            }

            const avatarColor = post.is_anonymous ? '#4b5563' : 'var(--primary-color)';

            const postHTML = `
                <div class="post-card">
                    <div class="post-header">
                        <div class="avatar" style="background-color: ${avatarColor}">${authorInitial}</div>
                        <div class="post-header-info">
                            <div class="post-author">${authorName} ${followBtnHTML}</div>
                            <span class="post-meta">${authorCourse} • ${new Date(post.created_at).toLocaleString()}</span>
                        </div>
                        ${deleteBtnHTML}
                    </div>
                    <div class="post-content">${post.content}</div>
                    <div class="post-badges">${badges}</div>
                    
                    <div class="post-actions">
                        <button class="action-btn like-btn ${likeClass}" data-postid="${post.id}">
                            ${likeIcon} <span class="like-count">${post.like_count}</span>
                        </button>
                        <button class="action-btn comment-btn" data-postid="${post.id}">
                            💬 <span class="comment-count">${post.comment_count}</span>
                        </button>
                    </div>

                    <div class="comments-section" id="comments-${post.id}">
                        <div class="comments-list" id="comments-list-${post.id}"></div>
                        <div class="comment-input-area">
                            <div class="avatar nav-avatar">${currentUser ? currentUser.username.charAt(0).toUpperCase() : 'U'}</div>
                            <input type="text" id="comment-input-${post.id}" placeholder="Write a comment...">
                            <button class="primary-btn submit-comment-btn" data-postid="${post.id}" style="padding: 8px 15px;">Send</button>
                        </div>
                    </div>
                </div>
            `;
            postsContainer.innerHTML += postHTML;
        });
    }

    // 5. LIVE SEARCH LOGIC (Moved to a separate function for reuse)
    function triggerSearch(term) {
        const searchTerm = term.toLowerCase();
        const filteredPosts = allPosts.filter(post => {
            const content = post.content.toLowerCase();
            const category = post.category.toLowerCase();
            const author = post.is_anonymous ? 'anonymous' : post.username.toLowerCase(); 

            return content.includes(searchTerm) || 
                   category.includes(searchTerm) || 
                   author.includes(searchTerm);
        });
        renderPosts(filteredPosts);
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            triggerSearch(e.target.value);
        });
    }

    // 6. Create a Post
    const createPostForm = document.getElementById('create-post-form');
    if (createPostForm) {
        createPostForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const content = document.getElementById('post-content').value;
            const category = document.getElementById('post-category').value;
            const is_anonymous = document.getElementById('post-anon').checked;
            const is_help_needed = document.getElementById('post-help').checked;

            try {
                const res = await fetch('/api/posts', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ content, category, is_anonymous, is_help_needed })
                });
                
                if (res.ok) {
                    document.getElementById('post-content').value = ''; 
                    document.getElementById('post-anon').checked = false;
                    document.getElementById('post-help').checked = false;
                    loadPosts(); 
                }
            } catch (err) { console.error("Failed to create post:", err); }
        });
    }

    // 7. Global Event Listener for Likes, Comments, Follows, Deletes
    postsContainer.addEventListener('click', async (e) => {
        // DELETE POST
        const deleteBtn = e.target.closest('.delete-post-btn');
        if (deleteBtn) {
            if (confirm("Are you sure you want to delete this post?")) {
                const postId = deleteBtn.dataset.postid;
                try {
                    const res = await fetch(`/api/posts/${postId}`, { method: 'DELETE' });
                    if (res.ok) loadPosts(); 
                } catch (err) { console.error("Delete error", err); }
            }
        }

        // LIKE
        const likeBtn = e.target.closest('.like-btn');
        if (likeBtn) {
            const postId = likeBtn.dataset.postid;
            try {
                const res = await fetch(`/api/posts/${postId}/like`, { method: 'POST' });
                if (res.ok) loadPosts(); 
            } catch (err) { console.error("Like error", err); }
        }

        // FOLLOW
        const followBtn = e.target.closest('.follow-btn');
        if (followBtn) {
            const targetUserId = followBtn.dataset.userid;
            try {
                const res = await fetch(`/api/users/${targetUserId}/follow`, { method: 'POST' });
                if (res.ok) loadPosts(); 
            } catch (err) { console.error("Follow error", err); }
        }

        // TOGGLE COMMENTS
        const commentBtn = e.target.closest('.comment-btn');
        if (commentBtn) {
            const postId = commentBtn.dataset.postid;
            const commentsSection = document.getElementById(`comments-${postId}`);
            
            if (commentsSection.style.display === 'block') {
                commentsSection.style.display = 'none';
            } else {
                commentsSection.style.display = 'block';
                loadComments(postId); 
            }
        }

        // SUBMIT COMMENT
        const submitCommentBtn = e.target.closest('.submit-comment-btn');
        if (submitCommentBtn) {
            const postId = submitCommentBtn.dataset.postid;
            const inputField = document.getElementById(`comment-input-${postId}`);
            const content = inputField.value.trim();
            
            if (content) {
                try {
                    const res = await fetch(`/api/posts/${postId}/comments`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ content })
                    });
                    if (res.ok) {
                        inputField.value = ''; 
                        loadComments(postId); 
                        loadPosts(); 
                    }
                } catch (err) { console.error("Comment submit error", err); }
            }
        }
    });

    // 8. Fetch Comments
    async function loadComments(postId) {
        const commentsList = document.getElementById(`comments-list-${postId}`);
        try {
            const res = await fetch(`/api/posts/${postId}/comments`);
            const comments = await res.json();
            
            if (comments.length === 0) {
                commentsList.innerHTML = '<p style="color:var(--text-muted); font-size:0.85rem;">No comments yet. Start the discussion!</p>';
                return;
            }

            commentsList.innerHTML = comments.map(c => `
                <div class="comment-item">
                    <div class="avatar nav-avatar">${c.username.charAt(0).toUpperCase()}</div>
                    <div class="comment-bubble">
                        <span class="comment-author">${c.username}</span> 
                        <span>${c.content}</span>
                    </div>
                </div>
            `).join('');
            
        } catch (err) {
            console.error("Load comments error", err);
            commentsList.innerHTML = '<p style="color:red; font-size:0.85rem;">Error loading comments.</p>';
        }
    }

    // 9. HANDLE TRENDING CLICKS (New Feature!)
    if (trendingList) {
        trendingList.addEventListener('click', (e) => {
            const trendItem = e.target.closest('li');
            if (trendItem) {
                const hashElement = trendItem.querySelector('.trend-hash');
                if (hashElement) {
                    // Extract text like "#Placements2026" and remove the "#"
                    const keyword = hashElement.textContent.replace('#', '');
                    
                    // Put the keyword in the search bar so the user sees what happened
                    if (searchInput) {
                        searchInput.value = keyword;
                    }
                    
                    // Trigger the search logic manually
                    triggerSearch(keyword);
                }
            }
        });
    }

    // Initial Load
    loadPosts();
});