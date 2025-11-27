const Post = require('../models/Post');
const Comment = require('../models/Comment');


const getUserDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    // Get all posts by user
    const posts = await Post.find({ author: userId }).sort({ createdAt: -1 });
    const postIds = posts.map(p => p._id);
    // Get all comments for these posts
    const comments = await Comment.find({ postId: { $in: postIds } });
    // Map postId to comment count
    const commentCountMap = {};
    comments.forEach(c => {
      commentCountMap[c.postId] = (commentCountMap[c.postId] || 0) + 1;
    });

    // Per-post stats
    const postStats = posts.map(post => ({
      _id: post._id,
      title: post.title,
      status: post.status,
      createdAt: post.createdAt,
      likes: post.likes ? post.likes.length : 0,
      dislikes: post.dislikes ? post.dislikes.length : 0,
      comments: commentCountMap[post._id] || 0,
      // Placeholder: random read time between 2-7 min
      readTime: Math.floor(Math.random() * 6) + 2
    }));

    // Overall stats
    const totalPosts = posts.length;
    const totalLikes = posts.reduce((sum, p) => sum + (p.likes ? p.likes.length : 0), 0);
    const totalDislikes = posts.reduce((sum, p) => sum + (p.dislikes ? p.dislikes.length : 0), 0);
    const totalComments = comments.length;
    const avgReadTime = postStats.length ? Math.round(postStats.reduce((sum, p) => sum + p.readTime, 0) / postStats.length) : 0;

    res.json({
      stats: {
        totalPosts,
        totalLikes,
        totalDislikes,
        totalComments,
        avgReadTime
      },
      posts: postStats
    });
  } catch (error) {
    console.error('getUserDashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get comprehensive analytics for user
const getAnalytics = async (req, res) => {
  try {
    const userId = req.user.id;
    const posts = await Post.find({ author: userId }).sort({ createdAt: -1 });
    const postIds = posts.map(p => p._id);
    const comments = await Comment.find({ postId: { $in: postIds } });

    // Comment count map
    const commentCountMap = {};
    comments.forEach(c => {
      commentCountMap[c.postId] = (commentCountMap[c.postId] || 0) + 1;
    });

    // Calculate overall stats
    const totalViews = posts.reduce((sum, p) => sum + (Array.isArray(p.views) ? p.views.length : 0), 0);
    const totalLikes = posts.reduce((sum, p) => sum + (p.likes ? p.likes.length : 0), 0);
    const totalDislikes = posts.reduce((sum, p) => sum + (p.dislikes ? p.dislikes.length : 0), 0);
    const totalComments = comments.length;
    const totalTimeSpent = posts.reduce((sum, p) => {
      if (Array.isArray(p.views)) {
        return sum + p.views.reduce((s, v) => s + (v.timeSpent || 0), 0);
      }
      return sum;
    }, 0);
    const avgTimeSpent = totalViews > 0 ? Math.round(totalTimeSpent / totalViews) : 0;
    const totalEngagement = totalLikes + totalDislikes + totalComments;
    const engagementRate = totalViews > 0 ? Math.round((totalEngagement / totalViews) * 100) : 0;

    // Per-post analytics
    const postsAnalytics = posts.map(post => {
      const viewCount = Array.isArray(post.views) ? post.views.length : 0;
      const timeSpent = Array.isArray(post.views)
        ? post.views.reduce((s, v) => s + (v.timeSpent || 0), 0)
        : 0;
      const avgTimePerView = viewCount > 0 ? Math.round(timeSpent / viewCount) : 0;
      const likes = post.likes ? post.likes.length : 0;
      const dislikes = post.dislikes ? post.dislikes.length : 0;
      const commentsCount = commentCountMap[post._id] || 0;
      const engagement = likes + dislikes + commentsCount;

      return {
        _id: post._id,
        title: post.title,
        status: post.status,
        views: viewCount,
        likes,
        dislikes,
        comments: commentsCount,
        timeSpent,
        avgTimePerView,
        engagement
      };
    });

    // Top performing posts (by views)
    const topPosts = [...postsAnalytics]
      .sort((a, b) => b.views - a.views)
      .slice(0, 5);

    // Views chart data (last 30 days)
    const viewsChartData = [];
    const today = new Date();
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      let viewsCount = 0;
      posts.forEach(post => {
        if (Array.isArray(post.views)) {
          post.views.forEach(view => {
            const viewDate = new Date(view.viewedAt).toISOString().split('T')[0];
            if (viewDate === dateStr) viewsCount++;
          });
        }
      });

      viewsChartData.push({
        date: `${date.getMonth() + 1}/${date.getDate()}`,
        views: viewsCount
      });
    }

    res.json({
      stats: {
        totalPosts: posts.length,
        totalViews,
        totalLikes,
        totalDislikes,
        totalComments,
        totalTimeSpent,
        engagementRate
      },
      posts: postsAnalytics,
      topPosts,
      viewsChartData
    });
  } catch (error) {
    console.error('getAnalytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get analytics for a specific post
const getPostAnalytics = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user.id;

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    // Verify user owns the post
    if (post.author.toString() !== userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const comments = await Comment.find({ postId });
    const viewCount = Array.isArray(post.views) ? post.views.length : 0;
    const totalTimeSpent = Array.isArray(post.views)
      ? post.views.reduce((s, v) => s + (v.timeSpent || 0), 0)
      : 0;
    const avgTimePerView = viewCount > 0 ? Math.round(totalTimeSpent / viewCount) : 0;
    const likes = post.likes ? post.likes.length : 0;
    const dislikes = post.dislikes ? post.dislikes.length : 0;
    const commentsCount = comments.length;
    const engagement = likes + dislikes + commentsCount;

    // View history
    const viewsData = Array.isArray(post.views)
      ? post.views.map(v => ({
        viewedAt: v.viewedAt,
        timeSpent: v.timeSpent || 0
      })).sort((a, b) => new Date(b.viewedAt) - new Date(a.viewedAt))
      : [];

    res.json({
      _id: post._id,
      title: post.title,
      createdAt: post.createdAt,
      views: viewCount,
      likes,
      dislikes,
      comments: commentsCount,
      totalTimeSpent,
      avgTimePerView,
      engagement,
      viewsData
    });
  } catch (error) {
    console.error('getPostAnalytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getUserDashboard, getAnalytics, getPostAnalytics };

