import { useEffect, useState, useCallback } from "react"
import { View, Text, FlatList, TextInput, StyleSheet, TouchableOpacity, Alert, RefreshControl ,Share} from "react-native"
import axios from "axios"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { useFocusEffect, useNavigation } from "@react-navigation/native"
import Icon from "react-native-vector-icons/MaterialCommunityIcons"
import MessagesList from "./messagelist" ;
import { Image } from "react-native"
import { ActivityIndicator } from 'react-native';


const Home = () => {


   const [posts, setPosts] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [userId, setUserId] = useState("");
  const [userName, setUserName] = useState("");
  const [refreshing, setRefreshing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [expandedComments, setExpandedComments] = useState({})
  const [usersData, setUsersData] = useState({})
  const [activeTab, setActiveTab] = useState("Students and teachers");
  const [likingPostId, setLikingPostId] = useState(null);
  const navigation = useNavigation()

  useEffect(() => {
    const fetchUser = async () => {
      const id = await AsyncStorage.getItem("userId")
      const name = await AsyncStorage.getItem("userName")
      setUserId(id)
      setUserName(name)
    }
    fetchUser()
  }, [])

  const fetchUserData = async (userIds) => {
    try {
      const uniqueUserIds = [...new Set(userIds.filter((id) => id && !usersData[id]))]
      if (uniqueUserIds.length === 0) return

      const userPromises = uniqueUserIds.map((id) =>
        axios
          .get(`https://kanu-youtube.onrender.com/api/users/profile/${id}`)
          .then((res) => ({ id, data: res.data.user }))
          .catch((err) => ({ id, data: null })),
      )

      const userResults = await Promise.all(userPromises)
      const newUsersData = {}
      userResults.forEach(({ id, data }) => {
        if (data) {
          newUsersData[id] = data
        }
      })

      setUsersData((prev) => ({ ...prev, ...newUsersData }))
    } catch (error) {
      console.error("Error fetching user data:", error)
    }
  }

  const fetchPosts = async () => {
    try {
      setLoading(true)
      const res = await axios.get("https://kanu-youtube.onrender.com/api/posts/")
      const posts = res.data.posts || []
      setPosts(posts)

      const commentUserIds = []
      posts.forEach((post) => {
        if (post.comments && post.comments.length > 0) {
          post.comments.forEach((comment) => {
            const commentUserId =
              typeof comment.userId === "object" ? comment.userId._id || comment.userId.id : comment.userId
            if (commentUserId) {
              commentUserIds.push(commentUserId)
            }
          })
        }
      })

      if (commentUserIds.length > 0) {
        await fetchUserData(commentUserIds)
      }
    } catch (err) {
      console.error("Error fetching posts:", err.response?.data || err.message)
      Alert.alert("Error", "Failed to load posts")
    } finally {
      setLoading(false)
    }
  }

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    await fetchPosts()
    setRefreshing(false)
  }, [])

  useFocusEffect(
    useCallback(() => {
      fetchPosts()
    }, []),
  )



    const handleLike = async (postId) => {
        setLikingPostId(postId); // Add this at the start
  try {
    if (!userId) {
      Alert.alert("Login Required", "Please sign in to like posts");
      return;
    }

    // Get current post state before making changes
    const currentPost = posts.find(post => post._id === postId);
    if (!currentPost) {
      console.error("Post not found for like action");
      return;
    }

    // Determine current like state
    const currentLikes = Array.isArray(currentPost.likes) ? currentPost.likes : [];
    const isLiked = currentLikes.includes(userId.toString());

    // Optimistic UI update
    setPosts(prevPosts => 
      prevPosts.map(post => {
        if (post._id === postId) {
          return {
            ...post,
            likes: isLiked
              ? currentLikes.filter(id => id !== userId.toString())
              : [...currentLikes, userId.toString()]
          };
        }
        return post;
      })
    );

    // API call
    const response = await axios.put(
      `https://kanu-youtube.onrender.com/api/posts/like/${postId}`,
      { userId },
      {
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    if (!response.data?.success) {
      throw new Error(response.data?.message || "Like operation failed");
    }

  } 
  catch (err) {
    // Enhanced error logging
    console.error("Like Error:", {
      timestamp: new Date().toISOString(),
      postId,
      userId,
      error: {
        name: err.name,
        message: err.message,
        response: err.response?.data,
        stack: err.stack
      }
    });

    // Revert UI by refetching posts
    fetchPosts();
    
    // User-friendly error message
    const errorMessage = err.response?.data?.message || 
                        err.message || 
                        "Couldn't update like. Please try again.";
    
    Alert.alert("Error", errorMessage);
  }
    finally {
    setLikingPostId(null); // Add this to ensure loading state is cleared
  }
};



  const handleComment = async (postId) => {
    if (!commentText.trim()) {
      Alert.alert("Error", "Please enter a comment")
      return
    }

    try {
      console.log("🔥 Posting comment:", { postId, userId, text: commentText })
      await axios.put(`https://kanu-youtube.onrender.com/api/posts/comment/${postId}`, {
        userId,
        text: commentText,
      })
      setCommentText("")
   
      await fetchPosts()
    } catch (err) {
      console.error("Comment error:", err)
      Alert.alert("Error", "Failed to comment")
    }
  }



  const handleShare = async (post) => {
  try {
    const result = await Share.share({
      message: `Check out this post: ${post.caption || 'Amazing content!'}`,
    });
  } catch (error) {
    Alert.alert('Error', 'Failed to share post');
  }
};




  const getCommentUserInfo = (comment) => {
    if (typeof comment.userId === "object" && comment.userId && comment.userId.name) {
      return {
        name: comment.userId.name || comment.userId.email || "User",
        avatar: (comment.userId.name || comment.userId.email || "U").charAt(0).toUpperCase(),
      }
    }

    const userIdString = typeof comment.userId === "object" ? comment.userId._id || comment.userId.id : comment.userId

    if (userIdString && usersData[userIdString]) {
      const userData = usersData[userIdString]
      return {
        name: userData.name || userData.email || "User",
        avatar: (userData.name || userData.email || "U").charAt(0).toUpperCase(),
      }
    }

    if (userIdString === userId && userName) {
      return {
        name: userName,
        avatar: userName.charAt(0).toUpperCase(),
      }
    }

    return {
      name: "User",
      avatar: "U",
    }
  }

  const toggleExpandComments = (postId) => {
    setExpandedComments((prev) => ({
      ...prev,
      [postId]: !prev[postId],
    }))
  }

  const formatCount = (count) => {
    if (count < 1000) return count.toString()
    if (count < 1000000) return `${(count / 1000).toFixed(1)}K`
    return `${(count / 1000000).toFixed(1)}M`
  }

  const formatTimeAgo = (dateString) => {
    const now = new Date()
    const date = new Date(dateString)
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60))

    if (diffInHours < 1) return "Just now"
    if (diffInHours < 24) return `${diffInHours}h ago`
    return `${Math.floor(diffInHours / 24)}d ago`
  }

  const renderPost = ({ item }) => 
   
  {
      const likesArray = Array.isArray(item.likes) ? item.likes : [];
  const isLiked = userId ? likesArray.includes(userId) : false;



        return(
           <View style={styles.post}>
      {/* User Info at Top */}
      {item.userId && (
        <View style={styles.userInfoTop}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {typeof item.userId === "object"
                ? (item.userId.name || item.userId.email || "U").charAt(0).toUpperCase()
                : "U"}
            </Text>
          </View>
          <View style={styles.userDetails}>
            <View style={styles.nameRow}>
              <Text style={styles.creatorName}>
                {typeof item.userId === "object" ? item.userId.name || item.userId.email : "Unknown User"}
              </Text>
              {typeof item.userId === "object" && item.userId.verified && (
                <View style={styles.verifiedBadge}>
                  <Text style={styles.verifiedText}>✓</Text>
                </View>
              )}
            </View>
            <Text style={styles.postDate}>{formatTimeAgo(item.createdAt)}</Text>
          </View>
        </View>
      )}

      {/* Post Content - Main Text */}
      <View style={styles.postContent}>
      

        {item.caption ? <Text>{item.caption}</Text> : null}
{item.imageUrl ? (
  <Image source={{ uri: item.imageUrl }} style={{ width: "100%", height: 200 }} />
) : null}

        

        {/* Hashtags */}
        <View style={styles.hashtagContainer}>
          <Text style={styles.hashtag}>#achievement</Text>
          <Text style={styles.hashtag}>#proud</Text>
        </View>
      </View>

    

    <View style={styles.actionRow}>
      <TouchableOpacity 
  onPress={() => handleLike(item._id)} 
  disabled={likingPostId === item._id}
  style={styles.actionButton}
>
  {likingPostId === item._id ? (
    <ActivityIndicator size="small" color="#e50914" />
  ) : (
    <Icon
      name={isLiked ? "heart" : "heart-outline"}
      size={20}
      color={isLiked ? "#e50914" : "#666"}
    />
  )}
  <Text style={styles.actionCount}>{likesArray.length}</Text>
</TouchableOpacity>




          <TouchableOpacity style={styles.actionButton}>
            <Icon name="comment-outline" size={20} color="#666" />
            <Text style={styles.actionCount}>{item.comments?.length || 0}</Text>
          </TouchableOpacity>
        <TouchableOpacity 
  style={styles.actionButton}
  onPress={() => handleShare(item)}
>
  <Icon name="share-outline" size={20} color="#666" />
  <Text style={styles.actionCount}>Share</Text>
</TouchableOpacity>
        </View>


      {/* Comment Section */}
      <View style={styles.commentSection}>
        <View style={styles.commentAvatar}>
          <Text style={styles.commentAvatarText}>{userName ? userName.charAt(0).toUpperCase() : "U"}</Text>
        </View>
        <TextInput
          placeholder="Add a comment..."
          value={commentText}
          onChangeText={setCommentText}
          style={styles.input}
          placeholderTextColor="#999"
        />
        <TouchableOpacity
          style={[styles.commentButton, !commentText.trim() && styles.commentButtonDisabled]}
          onPress={() => handleComment(item._id)}
          disabled={!commentText.trim()}
        >
          <Text style={styles.commentButtonText}>Post</Text>
        </TouchableOpacity>
      </View>

      {/* Comments */}
      {item.comments && item.comments.length > 0 && (
        <View style={styles.commentsContainer}>
          {(expandedComments[item._id] ? item.comments : item.comments.slice(0, 3)).map((cmt, index) => {
            const userInfo = getCommentUserInfo(cmt)
            return (
              <View key={index} style={styles.commentItem}>
                <View style={styles.commentUserAvatar}>
                  <Text style={styles.commentUserAvatarText}>{userInfo.avatar}</Text>
                </View>
                <View style={styles.commentContent}>
                  <Text style={styles.commentText}>
                    <Text style={styles.commentUser}>{userInfo.name}</Text> {cmt.text}
                  </Text>
                </View>
              </View>
            )
          })}
          {item.comments.length > 3 && (
            <TouchableOpacity style={styles.viewMoreComments} onPress={() => toggleExpandComments(item._id)}>
              <Text style={styles.moreComments}>
                {expandedComments[item._id] ? "Show less comments" : `View all ${item.comments.length} comments`}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
        )
  }

  const renderContent = () => {
    if (activeTab === "Messages") {
      return <MessagesList />
    }

    // For other tabs, show posts
    return (
      <FlatList
        data={posts}
        keyExtractor={(item) => item._id}
        renderItem={renderPost}
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No posts yet. Create your first post!</Text>
          </View>
        }
      />
    )
  }


  

  if (loading && activeTab !== "Messages") {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.loadingSpinner} />
        <Text style={styles.loadingText}>Loading amazing content...</Text>
      </View>
    )
  }

  return (
    <View style={styles.mainContainer}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Home</Text>
     


           <View style={styles.headerRight}>
       <TouchableOpacity style={styles.searchButton} onPress={() => navigation.navigate("Search")}>
        <Icon name="magnify" size={24} color="#000" />
        </TouchableOpacity>
     
</View>



      </View>

      {/* Tab Section */}
      <View style={styles.tabContainer}>
        {["teachers"].map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabButton, activeTab === tab && styles.activeTabButton]}
            onPress={() => setActiveTab(tab)}
          >
            <View style={styles.tabContent}>
              {tab === "Messages" && (
                <Icon
                  name="message-outline"
                  size={16}
                  color={activeTab === tab ? "#fff" : "#666"}
                  style={styles.tabIcon}
                />
              )}
              <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>{tab}</Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {renderContent()}
    </View>
  )
} ;

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
      paddingHorizontal: 16,
        paddingVertical: 12,
        paddingTop: Platform.OS === "android" ? 50 : 12,
        borderBottomWidth: 1,
        borderBottomColor: "#e1e5e9",
        elevation: 2,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "600",
    color: "#000",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  searchButton: {
    padding: 5,
    marginRight: 10,
  },
  notificationButton: {
    padding: 5,
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#fff",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  tabButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 10,
    borderRadius: 20,
    backgroundColor: "#f0f0f0",
  },
  activeTabButton: {
    backgroundColor: "#007AFF",
  },
  tabContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  tabIcon: {
    marginRight: 4,
  },
  tabText: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  activeTabText: {
    color: "#fff",
  },
  container: {
    paddingVertical: 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
  },
  loadingSpinner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: "#e0e0e0",
    borderTopColor: "#007AFF",
    marginBottom: 16,
  },
  loadingText: {
    color: "#666",
    fontSize: 16,
    fontWeight: "500",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 50,
  },
  emptyText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
  },
  post: {
    backgroundColor: "#fff",
    marginHorizontal: 0,
    marginBottom: 8,
    borderRadius: 0,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  userInfoTop: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    paddingBottom: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#007AFF",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  userDetails: {
    flex: 1,
    marginLeft: 12,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  creatorName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  verifiedBadge: {
    backgroundColor: "#007AFF",
    marginLeft: 6,
    paddingHorizontal: 4,
    borderRadius: 4,
  },
  verifiedText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "bold",
  },
  postDate: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  postContent: {
    paddingHorizontal: 15,
    paddingBottom: 15,
  },

  actionButton: {
  flexDirection: "row",
  alignItems: "center",
  marginRight: 20,
},
actionIcon: {
  marginRight: 6,
},
actionCount: {
  fontSize: 14,
  color: "#666",
  fontWeight: "500",
  marginLeft: 4, // Add some spacing between icon and count
},


  postText: {
    fontSize: 24,
    marginTop: 5,
    color: "#000",
    lineHeight: 22,
    marginBottom: 10,
  },
  hashtagContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  hashtag: {
    fontSize: 14,
    color: "#007AFF",
    marginRight: 8,
    fontWeight: "500",
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 20,
  },
  actionIcon: {
    marginRight: 6,
  },
  actionCount: {
    fontSize: 14,
    color: "#666",
    fontWeight: "500",
  },
  commentSection: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: "#f8f8f8",
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#007AFF",
    justifyContent: "center",
    alignItems: "center",
  },
  commentAvatarText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: "#fff",
    marginRight: 8,
    fontSize: 14,
    color: "#000",
  },
  commentButton: {
    backgroundColor: "#007AFF",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  commentButtonDisabled: {
    backgroundColor: "#ccc",
  },
  commentButtonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14,
  },
  commentsContainer: {
    paddingHorizontal: 15,
    paddingBottom: 15,
    backgroundColor: "#fff",
  },
  commentItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  commentUserAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#007AFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },
  commentUserAvatarText: {
    fontSize: 10,
    color: "#fff",
    fontWeight: "600",
  },
  commentContent: {
    flex: 1,
  },
  commentText: {
    fontSize: 14,
    color: "#333",
    lineHeight: 18,
  },
  commentUser: {
    fontWeight: "600",
    color: "#000",
  },
  viewMoreComments: {
    marginTop: 4,
    paddingVertical: 4,
  },
  moreComments: {
    color: "#666",
    fontSize: 12,
  },
}) ;


export default Home;




