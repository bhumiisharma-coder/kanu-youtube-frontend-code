import { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  Alert,
  TouchableOpacity,
  RefreshControl,
  Modal,
  TextInput,
  Switch,
  ScrollView,
  ActivityIndicator,
  Platform,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { launchImageLibrary } from "react-native-image-picker";
import { useTheme } from "../context/themecontext";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { getCurrentUserId } from "../utils/getid";
import CoursePlaylistButton from "./playlistbtn";
import axios from "axios";

const API_URL = "https://kanu-youtube.onrender.com";

const Profile = ({ onLogout }) => {
  const [userPosts, setUserPosts] = useState([]);
  const [userId, setUserId] = useState("");
  const [userData, setUserData] = useState({
    name: "",
    email: "",
    profilePicture: "",
    bio: "",
    isVerified: false,
    isPrivate: false,
    followersCount: 0,
    followingCount: 0,
    _id: "",
  });
  const [connectionCount, setConnectionCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("posts");
  const [userStats, setUserStats] = useState({
    totalPosts: 0,
    totalLikes: 0,
    totalVideos: 0,
    totalImages: 0,
  });
  const [deleting, setDeleting] = useState(false);
  const [userPlaylists, setUserPlaylists] = useState([]);
  const [playlistStats, setPlaylistStats] = useState({
    totalPlaylists: 0,
    totalVideos: 0,
    totalViews: 0,
  });
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [changePasswordModalVisible, setChangePasswordModalVisible] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editIsPrivate, setEditIsPrivate] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [updating, setUpdating] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const navigation = useNavigation();
  const { colors, isDarkMode, toggleTheme } = useTheme();
  const [userDesignation, setUserDesignation] = useState("Tresdier");
  const [userCourses, setUserCourses] = useState([]);
  const [userAchievements, setUserAchievements] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [expandedComments, setExpandedComments] = useState({});
  const [usersDataCache, setUsersDataCache] = useState({});

  useEffect(() => {
    const loadUserId = async () => {
      const id = await getCurrentUserId();
      setUserId(id);
    };
    loadUserId();
  }, []);

  const fetchConnectionCount = async () => {
    try {
      const id = await getCurrentUserId();
      if (!id) return;
      
      const res = await axios.get(`${API_URL}/api/connections/accepted/${id}`);
      if (res.data.success) {
        setConnectionCount(res.data.connections.length);
      }
    } catch (err) {
      console.error("Error fetching connection count:", err);
    }
  };

  const fetchUserDataForComments = async (userIds) => {
    try {
      const uniqueUserIds = [...new Set(userIds.filter((id) => id && !usersDataCache[id]))];
      if (uniqueUserIds.length === 0) return;
      const userPromises = uniqueUserIds.map((id) =>
        axios
          .get(`${API_URL}/api/users/profile/${id}`)
          .then((res) => ({ id, data: res.data.user }))
          .catch((err) => ({ id, data: null })),
      );
      const userResults = await Promise.all(userPromises);
      const newUsersData = {};
      userResults.forEach(({ id, data }) => {
        if (data) {
          newUsersData[id] = data;
        }
      });
      setUsersDataCache((prev) => ({ ...prev, ...newUsersData }));
    } catch (error) {
      console.error("Error fetching user data for comments:", error);
    }
  };

  const fetchUserData = async (id) => {
    try {
      const res = await axios.get(`${API_URL}/api/users/profile/${id}`);
      if (res.data.success) {
        const user = res.data.user;
        setUserData(user);
        setEditName(user.name);
        setEditEmail(user.email);
        setEditBio(user.bio || "");
        setEditIsPrivate(user.isPrivate || false);
      }
    } catch (err) {
      console.error("Error fetching user data:", err);
      Alert.alert("Error", "Failed to load user data");
    }
  };

  const fetchUserPlaylists = async () => {
    try {
      const id = await AsyncStorage.getItem("userId");
      if (!id) return;
      const res = await axios.get(`${API_URL}/api/course-playlists/user/${id}`);
      if (res.data.success) {
        const playlists = res.data.playlists || [];
        setUserPlaylists(playlists);
        const totalVideos = playlists.reduce((sum, playlist) => sum + (playlist.videos?.length || 0), 0);
        const totalViews = playlists.reduce((sum, playlist) => sum + (playlist.views || 0), 0);
        setPlaylistStats({
          totalPlaylists: playlists.length,
          totalVideos,
          totalViews,
        });
      }
    } catch (err) {
      console.error("Error fetching user playlists:", err);
    }
  };

  const fetchUserPosts = async () => {
    try {
      setLoading(true);
      const id = await AsyncStorage.getItem("userId");
      setUserId(id);
      await fetchUserData(id);
      await fetchConnectionCount();
      const res = await axios.get(`${API_URL}/api/posts/user/${id}`);
      const posts = res.data.posts || [];
      setUserPosts(posts);
      const totalLikes = posts.reduce((sum, post) => sum + (post.likes?.length || 0), 0);
      const totalVideos = posts.filter((post) => post.videoUrl).length;
      const totalImages = posts.filter((post) => post.imageUrl && !post.videoUrl).length;
      setUserStats({
        totalPosts: posts.length,
        totalLikes,
        totalVideos,
        totalImages,
      });
      
      const commentUserIds = [];
      posts.forEach((post) => {
        if (post.comments && post.comments.length > 0) {
          post.comments.forEach((comment) => {
            const commentUserId =
              typeof comment.userId === "object" ? comment.userId._id || comment.userId.id : comment.userId;
            if (commentUserId) {
              commentUserIds.push(commentUserId);
            }
          });
        }
      });
      if (commentUserIds.length > 0) {
        await fetchUserDataForComments(commentUserIds);
      }
    } catch (err) {
      console.error("Profile fetch error:", err);
      Alert.alert("Error", "Failed to load your posts");
    } finally {
      setLoading(false);
    }
  };

  const fetchUserCourses = async () => {
    try {
      const id = await AsyncStorage.getItem("userId");
      if (!id) return;
      const res = await axios.get(`${API_URL}/api/courses/user/${id}`);
      const fetchedCourses = res.data.courses || [];
      setUserCourses(fetchedCourses);
      const commentUserIds = [];
      fetchedCourses.forEach((course) => {
        if (course.comments && course.comments.length > 0) {
          course.comments.forEach((comment) => {
            const commentUserId =
              typeof comment.userId === "object" ? comment.userId._id || comment.userId.id : comment.userId;
            if (commentUserId) {
              commentUserIds.push(commentUserId);
            }
          });
        }
      });
      if (commentUserIds.length > 0) {
        await fetchUserDataForComments(commentUserIds);
      }
    } catch (err) {
      console.error("Error fetching user courses:", err);
    }
  };

  const fetchUserAchievements = async () => {
    try {
      const id = await getCurrentUserId();
      if (!id) return;
      const res = await axios.get(`${API_URL}/api/users/achievements/${id}`);
      if (res.data.success) {
        setUserAchievements(res.data.achievements);
      }
    } catch (err) {
      console.error("Error fetching user achievements:", err);
      setUserAchievements([]);
      Alert.alert("Error", "Failed to load achievements.");
    }
  };

  useFocusEffect(
    useCallback(() => {
      if (userId) {
        fetchUserPosts();
        fetchUserCourses();
        fetchUserAchievements();
        fetchUserPlaylists();
      }
    }, [userId]),
  );

  const handleProfilePictureUpload = () => {
    const options = {
      mediaType: "photo",
      quality: 0.8,
      includeBase64: false,
    };
    launchImageLibrary(options, (response) => {
      if (response.didCancel || response.errorMessage) return;
      if (response.assets && response.assets[0]) {
        uploadProfilePicture(response.assets[0]);
      }
    });
  };

  const uploadProfilePicture = async (asset) => {
    try {
      setUploadingImage(true);
      const formData = new FormData();
      formData.append("image", {
        uri: asset.uri,
        type: asset.type || "image/jpeg",
        name: asset.fileName || `profile_${Date.now()}.jpg`,
      });
      const uploadRes = await axios.post(`${API_URL}/api/upload/image`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 120000,
      });
      if (uploadRes.data && uploadRes.data.success) {
        const profileRes = await axios.put(`${API_URL}/api/users/profile-picture/${userId}`, {
          profilePicture: uploadRes.data.url,
        });
        if (profileRes.data.success) {
          setUserData(profileRes.data.user);
          Alert.alert("Success", "Profile picture updated!");
        }
      }
    } catch (err) {
      console.error("Upload error:", err);
      Alert.alert("Error", "Failed to upload profile picture");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert("Error", "All fields are required");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Error", "New passwords do not match");
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert("Error", "Password must be at least 6 characters");
      return;
    }
    try {
      setUpdating(true);
      const res = await axios.put(`${API_URL}/api/users/change-password/${userId}`, {
        currentPassword,
        newPassword,
      });
      if (res.data.success) {
        Alert.alert("Success", "Password changed successfully!");
        setChangePasswordModalVisible(false);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch (err) {
      console.error("Password change error:", err);
      Alert.alert("Error", err.response?.data?.message || "Failed to change password");
    } finally {
      setUpdating(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          try {
            await AsyncStorage.multiRemove(["userId", "userEmail"]);
            if (onLogout) {
              onLogout();
            }
          } catch (error) {
            Alert.alert("Error", "Failed to logout");
          }
        },
      },
    ]);
  };

  const handleUpdateProfile = async () => {
    if (!editName.trim()) {
      Alert.alert("Error", "Name is required");
      return;
    }
    if (editBio.length > 150) {
      Alert.alert("Error", "Bio must be 150 characters or less");
      return;
    }
    try {
      setUpdating(true);
      const res = await axios.put(`${API_URL}/api/users/profile/${userId}`, {
        name: editName.trim(),
        bio: editBio.trim(),
        isPrivate: editIsPrivate,
      });
      if (res.data.success) {
        setUserData(res.data.user);
        setEditModalVisible(false);
        Alert.alert("Success", "Profile updated successfully!");
      }
    } catch (err) {
      console.error("Update profile error:", err);
      Alert.alert("Error", err.response?.data?.message || "Failed to update profile");
    } finally {
      setUpdating(false);
    }
  };

  const getFilteredPosts = () => {
    switch (activeTab) {
      case "posts":
        return userPosts;
      case "courses":
        return userCourses;
      case "achievements":
        return userAchievements;
      case "playlists":
        return userPlaylists;
      case "videos":
        return userPosts.filter((post) => post.videoUrl);
      case "images":
        return userPosts.filter((post) => post.imageUrl && !post.videoUrl);
      default:
        return userPosts;
    }
  };

  const getVideoThumbnail = (videoUrl) => {
    if (!videoUrl) return null;
    if (videoUrl.includes("cloudinary.com")) {
      return videoUrl
        .replace("/video/upload/", "/video/upload/so_2,w_300,h_200,c_fill,q_auto/")
        .replace(/\.(mp4|mov|avi|mkv|webm)$/, ".jpg");
    }
    return "https://via.placeholder.com/300x200/1a1a1a/ffffff?text=📹+Video";
  };

  const handlePostPress = (item) => {
    // Remove automatic navigation to video player in profile
  };

  const handleDeletePlaylist = (playlistId, playlistName) => {
    Alert.alert(
      "Delete Playlist",
      `Are you sure you want to delete "${playlistName?.substring(0, 30)}..."?\n\nThis action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            if (deleting) return;
            try {
              setDeleting(true);
              if (!playlistId || !userId) {
                Alert.alert("Error", "Missing playlist or user information");
                return;
              }
              const response = await axios.delete(`${API_URL}/api/course-playlists/${playlistId}?userId=${userId}`, {
                timeout: 10000,
              });
              if (response.data && response.data.success) {
                Alert.alert("Success", "Playlist deleted successfully!");
                setUserPlaylists((prevPlaylists) => prevPlaylists.filter((playlist) => playlist._id !== playlistId));
                await fetchUserPlaylists();
              } else {
                Alert.alert("Error", response.data?.message || "Failed to delete playlist");
              }
            } catch (error) {
              console.error("❌ Delete playlist error:", error);
              if (error.code === "ECONNABORTED") {
                Alert.alert("Error", "Request timeout. Please check your internet connection.");
              } else if (error.response) {
                const errorMessage = error.response.data?.message || `Server error: ${error.response.status}`;
                Alert.alert("Error", errorMessage);
              } else if (error.request) {
                Alert.alert("Error", "Network error. Please check your internet connection.");
              } else {
                Alert.alert("Error", "An unexpected error occurred");
              }
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  const handleDeletePost = (postId, postCaption) => {
    Alert.alert(
      "Delete Post",
      `Are you sure you want to delete "${postCaption?.substring(0, 30)}..."?\n\nThis action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            if (deleting) return;
            try {
              setDeleting(true);
              if (!postId || !userId) {
                Alert.alert("Error", "Missing post or user information");
                return;
              }
              const response = await axios.delete(`${API_URL}/api/posts/${postId}?userId=${userId}`, {
                timeout: 10000,
              });
              if (response.data && response.data.success) {
                Alert.alert("Success", "Post deleted successfully!");
                setUserPosts((prevPosts) => prevPosts.filter((post) => post._id !== postId));
                await fetchUserPosts();
              } else {
                Alert.alert("Error", response.data?.message || "Failed to delete post");
              }
            } catch (error) {
              console.error("❌ Delete post error:", error);
              if (error.code === "ECONNABORTED") {
                Alert.alert("Error", "Request timeout. Please check your internet connection.");
              } else if (error.response) {
                const errorMessage = error.response.data?.message || `Server error: ${error.response.status}`;
                Alert.alert("Error", errorMessage);
              } else if (error.request) {
                Alert.alert("Error", "Network error. Please check your internet connection.");
              } else {
                Alert.alert("Error", "An unexpected error occurred");
              }
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  const handleLike = async (postId) => {
    try {
      await axios.put(`${API_URL}/api/posts/like/${postId}`, { userId });
      fetchUserPosts();
    } catch (err) {
      console.error("Like error:", err);
      Alert.alert("Error", "Failed to like post");
    }
  };

  const handleLikeCourse = async (courseId) => {
    if (!userId) {
      Alert.alert("Error", "Please login to like courses.");
      return;
    }
    try {
      await axios.put(`${API_URL}/api/courses/like/${courseId}`, { userId });
      fetchUserCourses();
    } catch (err) {
      console.error("Course like error:", err);
      Alert.alert("Error", "Failed to like course");
    }
  };

  const handleCommentCourse = async (courseId, commentText) => {
    if (!commentText.trim()) {
      Alert.alert("Error", "Please enter a comment.");
      return;
    }
    if (!userId) {
      Alert.alert("Error", "Please login to comment.");
      return;
    }
    try {
      await axios.put(`${API_URL}/api/courses/comment/${courseId}`, {
        userId,
        text: commentText.trim(),
      });
      setCommentText("");
      Alert.alert("Success", "Comment posted successfully!");
      fetchUserCourses();
    } catch (err) {
      console.error("Course comment error:", err);
      Alert.alert("Error", "Failed to post comment");
    }
  };

  const handleViewCourse = async (courseId) => {
    try {
      await axios.put(`${API_URL}/api/courses/view/${courseId}`);
      setUserCourses((prevCourses) =>
        prevCourses.map((course) => (course._id === courseId ? { ...course, views: (course.views || 0) + 1 } : course)),
      );
    } catch (err) {
      console.error("Course view increment error:", err);
    }
  };

  const handleDeleteCourse = (courseId, courseTitle) => {
    Alert.alert(
      "Delete Course",
      `Are you sure you want to delete "${courseTitle?.substring(0, 30)}..."?\n\nThis action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            if (deleting) return;
            try {
              setDeleting(true);
              if (!courseId || !userId) {
                Alert.alert("Error", "Missing course or user information");
                return;
              }
              const response = await axios.delete(`${API_URL}/api/courses/${courseId}?userId=${userId}`, {
                timeout: 10000,
              });
              if (response.data && response.data.success) {
                Alert.alert("Success", "Course deleted successfully!");
                setUserCourses((prevCourses) => prevCourses.filter((course) => course._id !== courseId));
                await fetchUserCourses();
              } else {
                Alert.alert("Error", response.data?.message || "Failed to delete course");
              }
            } catch (error) {
              console.error("❌ Delete course error:", error);
              if (error.code === "ECONNABORTED") {
                Alert.alert("Error", "Request timeout. Please check your internet connection.");
              } else if (error.response) {
                const errorMessage = error.response.data?.message || `Server error: ${error.response.status}`;
                Alert.alert("Error", errorMessage);
              } else if (error.request) {
                Alert.alert("Error", "Network error. Please check your internet connection.");
              } else {
                Alert.alert("Error", "An unexpected error occurred");
              }
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  const getCommentUserInfo = (comment) => {
    if (typeof comment.userId === "object" && comment.userId && comment.userId.name) {
      return {
        name: comment.userId.name || comment.userId.email || "User",
        avatar: (comment.userId.name || comment.userId.email || "U").charAt(0).toUpperCase(),
      };
    }
    const userIdString = typeof comment.userId === "object" ? comment.userId._id || comment.userId.id : comment.userId;
    if (userIdString && usersDataCache[userIdString]) {
      const userData = usersDataCache[userIdString];
      return {
        name: userData.name || userData.email || "User",
        avatar: (userData.name || userData.email || "U").charAt(0).toUpperCase(),
      };
    }
    return {
      name: "User",
      avatar: "U",
    };
  };

  const toggleExpandComments = (itemId) => {
    setExpandedComments((prev) => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };

     const renderPost = ({ item }) => {
  const isLiked =
    Array.isArray(item.likes) &&
    item.likes.some((like) => {
      const likeId = typeof like === "object" ? like._id : like;
      return likeId === userId;
    });

  // Get user info for the post
  const postUserInfo = () => {
    // First try to get from the post's userId object
    if (item.userId && typeof item.userId === "object" && item.userId.name) {
      return {
        name: item.userId.name,
        profilePicture: item.userId.profilePicture
      };
    }
    
    // If not available, try to get from usersDataCache
    const userIdString = typeof item.userId === "object" ? item.userId._id : item.userId;
    if (userIdString && usersDataCache[userIdString]) {
      return {
        name: usersDataCache[userIdString].name,
        profilePicture: usersDataCache[userIdString].profilePicture
      };
    }
    
    // Fallback to current user data if it's the current user's post
    if (userIdString === userId) {
      return {
        name: userData.name,
        profilePicture: userData.profilePicture
      };
    }
    
    // Final fallback
    return {
      name: "Unknown User",
      profilePicture: null
    };
  };

  const { name, profilePicture } = postUserInfo();

  return (
    <View style={[styles.postCard, { backgroundColor: colors.surface }]}>
      <View style={styles.postHeader}>
        <View style={styles.postUserAvatar}>
          {profilePicture ? (
            <Image source={{ uri: profilePicture }} style={styles.postAvatarImage} />
          ) : (
            <Text style={[styles.postAvatarText, { color: "#000" }]}>
              {name ? name.charAt(0).toUpperCase() : "U"}
            </Text>
          )}
        </View>
        <View style={styles.postUserInfo}>
          <Text style={[styles.postUserName, { color: colors.text }]}>{name}</Text>
          <Text style={[styles.postTime, { color: colors.textSecondary }]}>
            {item.createdAt
              ? new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : "N/A"}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.deleteButton, deleting && styles.deleteButtonDisabled]}
          onPress={() => handleDeletePost(item._id, item.caption)}
          activeOpacity={0.8}
          disabled={deleting}
        >
          <Text style={styles.deleteIcon}>{deleting ? "⏳" : "🗑️"}</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.postContent}>
        <Text style={[styles.postCaption, { color: colors.text }]}>{item.caption}</Text>
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.postImage} />
        ) : item.videoUrl ? (
          <TouchableOpacity
            style={styles.postVideoContainer}
            onPress={() =>
              navigation.navigate("VideoPlayer", {
                videoUrl: item.videoUrl,
                postData: item,
              })
            }
          >
            <Image source={{ uri: getVideoThumbnail(item.videoUrl) }} style={styles.postImage} />
            <View style={styles.videoOverlay}>
              <Text style={styles.videoIcon}>▶</Text>
            </View>
          </TouchableOpacity>
        ) : null}
        <View style={styles.postHashtags}>
          {item.hashtags &&
            item.hashtags.map((tag, index) => (
              <Text key={index} style={styles.hashtag}>
                #{tag}
              </Text>
           ) )}
        </View>
      </View>
      <View style={styles.postActions}>
        <TouchableOpacity style={styles.actionItem} onPress={() => handleLike(item._id)}>
          <Icon name={isLiked ? "heart" : "heart-outline"} size={18} color={isLiked ? "#e50914" : "#666"} />
          <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.likes?.length || 0}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionItem}>
          <Icon name="comment-outline" size={18} color="#666" />
          <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.comments?.length || 0}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionItem}>
          <Icon name="share-variant" size={18} color="#666" />
          <Text style={[styles.actionCount, { color: colors.textSecondary }]}>...</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

  const renderCourse = ({ item }) => {
    const isLiked =
      Array.isArray(item.likes) &&
      item.likes.some((like) => {
        const likeId = typeof like === "object" ? like._id : like;
        return likeId === userId;
      });
    const isCreator = item.createdBy?._id === userId;
    return (
      <TouchableOpacity
        style={[styles.courseCard, { backgroundColor: colors.surface }]}
        onPress={() => {
          handleViewCourse(item._id);
          navigation.navigate("VideoPlayer", { videoUrl: item.videoUrl, postData: item });
        }}
        activeOpacity={0.8}
      >
        <View style={styles.courseHeader}>
          <View style={styles.courseUserAvatar}>
            {item.createdBy?.profilePicture ? (
              <Image source={{ uri: item.createdBy.profilePicture }} style={styles.courseAvatarImage} />
            ) : (
              <Text style={[styles.courseAvatarText, { color: "#000" }]}>
                {item.createdBy?.name ? item.createdBy.name.charAt(0).toUpperCase() : "U"}
              </Text>
            )}
          </View>
          <View style={styles.courseUserInfo}>
            <Text style={[styles.courseInstructorName, { color: colors.text }]}>
              {item.instructorName || item.createdBy?.name || "Unknown Instructor"}
            </Text>
            <Text style={[styles.courseTime, { color: colors.textSecondary }]}>
              {item.createdAt
                ? new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                : "N/A"}
            </Text>
          </View>
          {isCreator && (
            <TouchableOpacity
              style={[styles.deleteButton, deleting && styles.deleteButtonDisabled]}
              onPress={() => handleDeleteCourse(item._id, item.title)}
              activeOpacity={0.8}
              disabled={deleting}
            >
              <Text style={styles.deleteIcon}>{deleting ? "⏳" : "🗑️"}</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.courseContent}>
          <Text style={[styles.courseTitle, { color: colors.text }]}>{item.title}</Text>
          {item.thumbnailUrl ? (
            <Image source={{ uri: item.thumbnailUrl }} style={styles.courseThumbnail} />
          ) : item.videoUrl ? (
            <View style={styles.courseVideoContainer}>
              <Image source={{ uri: getVideoThumbnail(item.videoUrl) }} style={styles.courseThumbnail} />
              <View style={styles.videoOverlay}>
                <Text style={styles.videoIcon}>▶</Text>
              </View>
            </View>
          ) : null}
          <Text style={[styles.courseDescription, { color: colors.textSecondary }]}>{item.description}</Text>
          <View style={styles.courseDetailsRow}>
            {item.category && (
              <Text style={[styles.courseDetail, { color: colors.textSecondary }]}>Category: {item.category}</Text>
            )}
            {item.price > 0 && (
              <Text style={[styles.courseDetail, { color: colors.textSecondary }]}>Price: ${item.price}</Text>
            )}
            {item.duration && (
              <Text style={[styles.courseDetail, { color: colors.textSecondary }]}>Duration: {item.duration}</Text>
            )}
          </View>
        </View>
        <View style={styles.courseActions}>
          <TouchableOpacity style={styles.actionItem} onPress={() => handleLikeCourse(item._id)}>
            <Icon name={isLiked ? "heart" : "heart-outline"} size={18} color={isLiked ? "#e50914" : "#666"} />
            <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.likes?.length || 0}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionItem}>
            <Icon name="comment-outline" size={18} color="#666" />
            <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.comments?.length || 0}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionItem}>
            <Icon name="eye-outline" size={18} color="#666" />
            <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.views || 0}</Text>
          </TouchableOpacity>
          <CoursePlaylistButton
            courseId={item._id}
            courseTitle={item.title}
            courseThumbnail={item.thumbnailUrl}
            instructorName={item.instructorName || item.createdBy?.name}
            duration={item.duration}
            price={item.price}
            size={18}
            color="#666"
            style={{ marginLeft: 10 }}
          />
        </View>
        <View style={styles.commentSection}>
          <TextInput
            placeholder="Add a comment..."
            value={commentText}
            onChangeText={setCommentText}
            style={[styles.commentInput, { backgroundColor: colors.background, color: colors.text }]}
            placeholderTextColor={colors.textSecondary}
          />
          <TouchableOpacity
            style={[styles.commentButton, !commentText.trim() && styles.commentButtonDisabled]}
            onPress={() => handleCommentCourse(item._id, commentText)}
            disabled={!commentText.trim()}
          >
            <Text style={styles.commentButtonText}>Post</Text>
          </TouchableOpacity>
        </View>
        {item.comments && item.comments.length > 0 && (
          <View style={styles.commentsContainer}>
            {(expandedComments[item._id] ? item.comments : item.comments.slice(0, 2)).map((cmt, index) => {
              const userInfo = getCommentUserInfo(cmt);
              return (
                <View key={index} style={styles.commentItem}>
                  <View style={styles.commentUserAvatar}>
                    <Text style={styles.commentUserAvatarText}>{userInfo.avatar}</Text>
                  </View>
                  <View style={styles.commentContent}>
                    <Text style={[styles.commentText, { color: colors.text }]}>
                      <Text style={[styles.commentUser, { color: colors.text }]}>{userInfo.name}</Text> {String(cmt.text)}
                    </Text>
                  </View>
                </View>
              );
            })}
            {item.comments.length > 2 && (
              <TouchableOpacity style={styles.viewMoreComments} onPress={() => toggleExpandComments(item._id)}>
                <Text style={[styles.moreComments, { color: colors.primary }]}>
                  {expandedComments[item._id] ? "Show less comments" : `View all ${item.comments.length} comments`}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderPlaylist = ({ item }) => {
    const isCreator = item.createdBy?._id === userId;
    return (
      <TouchableOpacity
        style={[styles.playlistCard, { backgroundColor: colors.surface }]}
        onPress={() => navigation.navigate("CoursePlaylistView", { playlistId: item._id })}
        activeOpacity={0.8}
      >
        <View style={styles.playlistHeader}>
          <View style={styles.playlistThumbnail}>
            {item.videos && item.videos.length > 0 ? (
              <Image
                source={{
                  uri: item.videos[0].thumbnailUrl || "https://via.placeholder.com/120x80/f0f0f0/666?text=📚",
                }}
                style={styles.playlistThumbnailImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.emptyPlaylistThumbnail}>
                <Icon name="playlist-music" size={32} color="#ccc" />
              </View>
            )}
            <View style={styles.courseCountBadge}>
              <Text style={styles.courseCountText}>{item.videos?.length || 0}</Text>
            </View>
          </View>
          <View style={styles.playlistInfo}>
            <Text style={[styles.playlistName, { color: colors.text }]} numberOfLines={2}>
              {item.name}
            </Text>
            {item.description && (
              <Text style={[styles.playlistDescription, { color: colors.textSecondary }]} numberOfLines={2}>
                {item.description}
              </Text>
            )}
            <View style={styles.playlistMeta}>
              <Text style={[styles.playlistStats, { color: colors.textSecondary }]}>
                {item.videos?.length || 0} videos • {item.views || 0} views
              </Text>
              <Text style={[styles.playlistPrivacy, { color: colors.textSecondary }]}>
                {item.isPrivate ? "🔒 Private" : "🌐 Public"}
              </Text>
            </View>
          </View>
          {isCreator && (
            <TouchableOpacity
              style={[styles.deleteButton, deleting && styles.deleteButtonDisabled]}
              onPress={() => handleDeletePlaylist(item._id, item.name)}
              activeOpacity={0.8}
              disabled={deleting}
            >
              <Text style={styles.deleteIcon}>{deleting ? "⏳" : "🗑️"}</Text>
            </TouchableOpacity>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const renderAchievement = ({ item }) => (
    <View style={[styles.achievementCard, { backgroundColor: colors.surface }]}>
      <View style={styles.achievementHeader}>
        {item.icon && <Icon name={item.icon} size={24} color="#007AFF" style={styles.achievementIcon} />}
        <Text style={[styles.achievementName, { color: colors.text }]}>{item.name}</Text>
      </View>
      <Text style={[styles.achievementDescription, { color: colors.textSecondary }]}>{item.description}</Text>
      <Text style={[styles.achievementDate, { color: colors.textSecondary }]}>Awarded: {item.date}</Text>
    </View>
  );

  const ProfileHeader = () => (
    <View style={[styles.profileHeader, { backgroundColor: colors.surface }]}>
      <View style={styles.topHeaderBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerIcon}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Profile</Text>
        <TouchableOpacity onPress={() => setSettingsModalVisible(true)} style={styles.headerIcon}>
          <Icon name="cog" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>
      
      <View style={styles.avatarContainer}>
        <TouchableOpacity onPress={handleProfilePictureUpload} disabled={uploadingImage}>
          <View style={[styles.avatar, { backgroundColor: "#E0F2F1" }]}>
            {userData.profilePicture ? (
              <Image source={{ uri: userData.profilePicture }} style={styles.avatarImage} />
            ) : (
              <Text style={[styles.avatarText, { color: "#000" }]}>
                {userData.name ? userData.name.charAt(0).toUpperCase() : "U"}
              </Text>
            )}
            {uploadingImage && (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator size="small" color="#fff" />
              </View>
            )}
          </View>
        </TouchableOpacity>
      </View>
      
      <View style={styles.userInfo}>
        <View style={styles.nameContainer}>
          <Text style={[styles.userName, { color: colors.text }]}>{userData.name || "User"}</Text>
          {userData.isVerified && <Text style={styles.verifiedBadge}>✅</Text>}
          {userData.isPrivate && <Text style={styles.privateBadge}>🔒</Text>}
        </View>
        
        {/* <Text style={[styles.userDesignation, { color: colors.textSecondary }]}>{userDesignation}</Text> */}
        
        {userData.bio && <Text style={[styles.userBio, { color: colors.text }]}>{userData.bio}</Text>}
        
        {/* LinkedIn-style connection display */}
        <View style={styles.linkedInStats}>
          <View style={styles.connectionContainer}>
            <Text style={[styles.connectionText, { color: "#007AFF" }]}>
              {connectionCount} connections 
            </Text>
            <TouchableOpacity 
              style={[styles.manageButton, { backgroundColor: "#007AFF" }]}
              onPress={() => navigation.navigate('ConnectionsListScreen')}
            >
              <Text style={styles.manageButtonText}> Manage my network </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
      
      <View style={[styles.tabsContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "posts" && styles.activeTab]}
          onPress={() => setActiveTab("posts")}
        >
          <Text
            style={[styles.tabText, { color: colors.textSecondary }, activeTab === "posts" && styles.activeTabText]}
          >
            Posts
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "courses" && styles.activeTab]}
          onPress={() => setActiveTab("courses")}
        >
          <Text
            style={[styles.tabText, { color: colors.textSecondary }, activeTab === "courses" && styles.activeTabText]}
          >
            Courses
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "playlists" && styles.activeTab]}
          onPress={() => setActiveTab("playlists")}
        >
          <Text
            style={[styles.tabText, { color: colors.textSecondary }, activeTab === "playlists" && styles.activeTabText]}
          >
            Playlists
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === "achievements" && styles.activeTab]}
          onPress={() => setActiveTab("achievements")}
        >
          <Text
            style={[
              styles.tabText,
              { color: colors.textSecondary },
              activeTab === "achievements" && styles.activeTabText,
            ]}
          >
            Achievements
          </Text>
        </TouchableOpacity>
        
       
        
      
       
      </View>

       
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={getFilteredPosts()}
        keyExtractor={(item) => item._id || item.id}
        renderItem={({ item }) => {
          if (activeTab === "posts" || activeTab === "videos" || activeTab === "images") {
            return renderPost({ item });
          } else if (activeTab === "courses") {
            return renderCourse({ item });
          } else if (activeTab === "playlists") {
            return renderPlaylist({ item });
          } else if (activeTab === "achievements") {
            return renderAchievement({ item });
          }
          return null;
        }}
        numColumns={1}
        ListHeaderComponent={<ProfileHeader />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon
              name={
                activeTab === "posts"
                  ? "post-outline"
                  : activeTab === "courses"
                    ? "school-outline"
                    : activeTab === "playlists"
                      ? "playlist-music"
                      : "trophy-outline"
              }
              size={64}
              color={colors.textSecondary}
            />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {activeTab === "posts"
                ? "No posts yet"
                : activeTab === "videos"
                  ? "No videos yet"
                  : activeTab === "images"
                    ? "No images yet"
                    : activeTab === "courses"
                      ? "No courses yet"
                      : activeTab === "playlists"
                        ? "No playlists yet"
                        : "No achievements yet"}
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              {activeTab === "posts"
                ? "Tap the + button to create your first post!"
                : activeTab === "playlists"
                  ? "Tap the + button to create your first playlist!"
                  : "Start creating content to see it here!"}
            </Text>
          </View>
        }
        refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchUserPosts} />}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      />


       {(activeTab === "posts" || activeTab === "courses" || activeTab === "playlists") && (
      <TouchableOpacity
        style={[
          styles.fab,
          { 
            backgroundColor:'#007AFF',
            position: 'absolute',
            bottom: 20,
            right: 20,
          }
        ]}
        onPress={() => {
          if (activeTab === "posts") navigation.navigate("CreatePostScreen");
          if (activeTab === "courses") navigation.navigate("CreateCourseScreen");
          if (activeTab === "playlists") navigation.navigate("CreateCoursePlaylist");
        }}
      >
        <Icon name="plus" size={24} color="#fff" />
      </TouchableOpacity>
    )}



      
      {/* Edit Profile Modal */}
      <Modal
        visible={editModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Edit Profile</Text>
              <Text style={[styles.inputLabel, { color: colors.text }]}>Name</Text>
              <TextInput
                style={[
                  styles.modalInput,
                  { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
                ]}
                value={editName}
                onChangeText={setEditName}
                placeholder="Enter your name"
                placeholderTextColor={colors.textSecondary}
                maxLength={50}
              />
              <Text style={[styles.inputLabel, { color: colors.text }]}>Email</Text>
              <TextInput
                style={[
                  styles.modalInput,
                  styles.readOnlyInput,
                  { backgroundColor: colors.border, color: colors.textSecondary, borderColor: colors.border },
                ]}
                value={editEmail}
                editable={false}
                placeholder="Email cannot be changed"
                placeholderTextColor={colors.textSecondary}
              />
              <Text style={[styles.inputLabel, { color: colors.text }]}>Bio</Text>
              <TextInput
                style={[
                  styles.modalInput,
                  styles.bioInput,
                  { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
                ]}
                value={editBio}
                onChangeText={setEditBio}
                placeholder="Tell us about yourself..."
                placeholderTextColor={colors.textSecondary}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                maxLength={150}
              />
              <Text style={[styles.characterCount, { color: colors.textSecondary }]}>
                {editBio.length}/150 characters
              </Text>
              <View style={styles.privacySection}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Privacy Settings</Text>
                <View style={[styles.settingItem, { borderBottomColor: colors.border }]}>
                  <View style={styles.settingLeft}>
                    <Text style={styles.settingIcon}>🔒</Text>
                    <View>
                      <Text style={[styles.settingText, { color: colors.text }]}>Private Account</Text>
                      <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                        Only approved followers can see your posts
                      </Text>
                    </View>
                  </View>
                  <Switch
                    value={editIsPrivate}
                    onValueChange={setEditIsPrivate}
                    trackColor={{ false: colors.border, true: "#e50914" }}
                    thumbColor={editIsPrivate ? "#fff" : "#f4f3f4"}
                  />
                </View>
                <View style={[styles.settingItem, { borderBottomColor: colors.border }]}>
                  <View style={styles.settingLeft}>
                    <Text style={styles.settingIcon}>✅</Text>
                    <View>
                      <Text style={[styles.settingText, { color: colors.text }]}>Verified Account</Text>
                      <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                        {userData.isVerified ? "Your account is verified" : "Verification is handled by administrators"}
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[styles.verifiedStatus, { color: userData.isVerified ? "#4CAF50" : colors.textSecondary }]}
                  >
                    {userData.isVerified ? "Verified" : "Not Verified"}
                  </Text>
                </View>
              </View>
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.cancelButton, { backgroundColor: colors.border }]}
                  onPress={() => setEditModalVisible(false)}
                >
                  <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.saveButton, updating && styles.disabledButton]}
                  onPress={handleUpdateProfile}
                  disabled={updating}
                >
                  <Text style={styles.saveButtonText}>{updating ? "Saving..." : "Save"}</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>

          
        </View>
      </Modal>
      
      {/* Settings Modal */}
      <Modal
        visible={settingsModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSettingsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.settingsModalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Settings</Text>
            <ScrollView style={styles.settingsScroll}>
              <TouchableOpacity
                style={[styles.settingItem, { borderBottomColor: colors.border }]}
                onPress={() => {
                  setSettingsModalVisible(false);
                  setEditModalVisible(true);
                }}
              >
                <View style={styles.settingLeft}>
                  <Text style={styles.settingIcon}>✏️</Text>
                  <Text style={[styles.settingText, { color: colors.text }]}>Edit Profile</Text>
                </View>
                <Text style={[styles.settingArrow, { color: colors.textSecondary }]}>›</Text>
              </TouchableOpacity>
              <View style={[styles.settingItem, { borderBottomColor: colors.border }]}>
                <View style={styles.settingLeft}>
                  <Text style={styles.settingIcon}>🌙</Text>
                  <Text style={[styles.settingText, { color: colors.text }]}>Dark Mode</Text>
                </View>
                <Switch
                  value={isDarkMode}
                  onValueChange={toggleTheme}
                  trackColor={{ false: colors.border, true: "#e50914" }}
                />
              </View>
              <TouchableOpacity
                style={[styles.settingItem, { borderBottomColor: colors.border }]}
                onPress={() => {
                  setSettingsModalVisible(false);
                  setChangePasswordModalVisible(true);
                }}
              >
                <View style={styles.settingLeft}>
                  <Text style={styles.settingIcon}>🔒</Text>
                  <Text style={[styles.settingText, { color: colors.text }]}>Change Password</Text>
                </View>
                <Text style={[styles.settingArrow, { color: colors.textSecondary }]}>›</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.settingItem, { borderBottomColor: colors.border }]}
                onPress={() => {
                  setSettingsModalVisible(false);
                  navigation.navigate("ConnectionsScreen");
                }}
              >
                <View style={styles.settingLeft}>
                  <Text style={styles.settingIcon}>👥</Text>
                  <Text style={[styles.settingText, { color: colors.text }]}>Manage Connections</Text>
                </View>
                <Text style={[styles.settingArrow, { color: colors.textSecondary }]}>›</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.settingItem, { borderBottomColor: colors.border }]}
                onPress={() => {
                  setSettingsModalVisible(false);
                  navigation.navigate("CoursePlaylistManager");
                }}
              >
                <View style={styles.settingLeft}>
                  <Text style={styles.settingIcon}>📚</Text>
                  <Text style={[styles.settingText, { color: colors.text }]}>Manage Playlists</Text>
                </View>
                <Text style={[styles.settingArrow, { color: colors.textSecondary }]}>›</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.settingItem, { borderBottomColor: colors.border }]}
                onPress={() => {
                  setSettingsModalVisible(false);
                  navigation.navigate("SavedVideos");
                }}
              >
                <View style={styles.settingLeft}>
                  <Text style={styles.settingIcon}>❤️</Text>
                  <Text style={[styles.settingText, { color: colors.text }]}>Saved</Text>
                </View>
                <Text style={[styles.settingArrow, { color: colors.textSecondary }]}>›</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.settingItem, { borderBottomColor: colors.border }]}
                onPress={() => {
                  setSettingsModalVisible(false);
                  handleLogout();
                }}
              >
                <View style={styles.settingLeft}>
                  <Text style={styles.settingIcon}>🚪</Text>
                  <Text style={[styles.settingText, { color: "#e50914" }]}>Logout</Text>
                </View>
                <Text style={[styles.settingArrow, { color: colors.textSecondary }]}>›</Text>
              </TouchableOpacity>
            </ScrollView>
            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: colors.border }]}
              onPress={() => setSettingsModalVisible(false)}
            >
              <Text style={[styles.closeButtonText, { color: colors.text }]}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      
      {/* Change Password Modal */}
      <Modal
        visible={changePasswordModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setChangePasswordModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Change Password</Text>
            <Text style={[styles.inputLabel, { color: colors.text }]}>Current Password</Text>
            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
              ]}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              placeholder="Enter current password"
              placeholderTextColor={colors.textSecondary}
              secureTextEntry
            />
            <Text style={[styles.inputLabel, { color: colors.text }]}>New Password</Text>
            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
              ]}
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Enter new password"
              placeholderTextColor={colors.textSecondary}
              secureTextEntry
            />
            <Text style={[styles.inputLabel, { color: colors.text }]}>Confirm New Password</Text>
            <TextInput
              style={[
                styles.modalInput,
                { backgroundColor: colors.background, color: colors.text, borderColor: colors.border },
              ]}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Confirm new password"
              placeholderTextColor={colors.textSecondary}
              secureTextEntry
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.cancelButton, { backgroundColor: colors.border }]}
                onPress={() => {
                  setChangePasswordModalVisible(false);
                  setCurrentPassword("");
                  setNewPassword("");
                  setConfirmPassword("");
                }}
              >
                <Text style={[styles.cancelButtonText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveButton, updating && styles.disabledButton]}
                onPress={handleChangePassword}
                disabled={updating}
              >
                <Text style={styles.saveButtonText}>{updating ? "Changing..." : "Change Password"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
   
   
   
   
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative', // This is important
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    backgroundColor:"007AFF",
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  listContainer: {
    paddingBottom: 20,
  },
  profileHeader: {
    paddingBottom: 0,
    marginBottom: 10,
  },
  topHeaderBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: Platform.OS === "android" ? 50 : 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  headerIcon: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
  },
  avatarContainer: {
    alignItems: "center",
    paddingTop: 20,
    paddingBottom: 10,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#E0F2F1",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#ccc",
    position: "relative",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 60,
  },
  avatarText: {
    fontSize: 48,
    fontWeight: "bold",
    color: "#000",
  },
  uploadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 60,
    justifyContent: "center",
    alignItems: "center",
  },
  userInfo: {
    alignItems: "center",
    paddingBottom: 20,
  },
  nameContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  userName: {
    fontSize: 28,
    fontWeight: "bold",
    marginRight: 8,
  },
  userDesignation: {
    fontSize: 14,
    color: "#666",
    marginBottom: 10,
  },
  verifiedBadge: {
    fontSize: 18,
    marginRight: 4,
  },
  privateBadge: {
    fontSize: 16,
  },
  userBio: {
    fontSize: 14,
    textAlign: "center",
    marginHorizontal: 20,
    marginBottom: 8,
    lineHeight: 20,
    marginTop: 5,
  },
  linkedInStats: {
    width: "100%",
    paddingHorizontal: 16,
    marginTop: 10,
  },
  connectionContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  connectionText: {
    fontSize: 14,
    fontWeight: "500",
  },
  manageButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 4,
  },
  manageButtonText: {
    color: "white",
    fontSize: 12,
    fontWeight: "500",
  },
  tabsContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    borderBottomWidth: 1,
    paddingHorizontal: 10,
    position: "relative",
  },
  tab: {
    flex: 1,
    paddingVertical: 15,
    alignItems: "center",
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  activeTab: {
    borderBottomColor: "#007AFF",
  },
  tabText: {
    fontSize: 14,
    fontWeight: "500",
  },
  activeTabText: {
    color: "#007AFF",
    fontWeight: "bold",
  },
  addPostButton: {
    position: "absolute",
    right: 10,
    top: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "#E0F2F1",
  },
  addCourseButton: {
    position: "absolute",
    right: 10,
    top: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "#E0F2F1",
  },
  addPlaylistButton: {
    position: "absolute",
    right: 10,
    top: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "#E0F2F1",
  },
  postCard: {
    marginHorizontal: 10,
    marginVertical: 8,
    borderRadius: 12,
    backgroundColor: "#fff",
    overflow: "hidden",
  },
  postHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    paddingBottom: 10,
  },
  postUserAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E0F2F1",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    overflow: "hidden",
  },
  postAvatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 20,
  },
  postAvatarText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000",
  },
  postUserInfo: {
    flex: 1,
  },
  postUserName: {
    fontSize: 16,
    fontWeight: "600",
  },
  postTime: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  postContent: {
    paddingHorizontal: 15,
    paddingBottom: 15,
  },
  postCaption: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 10,
  },
  postImage: {
    width: "100%",
    height: 200,
    borderRadius: 8,
    marginBottom: 10,
  },
  postVideoContainer: {
    position: "relative",
  },
  postHashtags: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 5,
  },
  hashtag: {
    fontSize: 14,
    color: "#007AFF",
    marginRight: 8,
    fontWeight: "500",
  },
  postActions: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  actionItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 20,
  },
  actionCount: {
    fontSize: 14,
    marginLeft: 6,
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "500",
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 32,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    borderRadius: 20,
    padding: 20,
    width: "90%",
    maxWidth: 400,
    maxHeight: "85%",
  },
  settingsModalContent: {
    borderRadius: 20,
    padding: 20,
    width: "90%",
    maxWidth: 400,
    maxHeight: "80%",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 8,
    marginTop: 10,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  bioInput: {
    height: 80,
    textAlignVertical: "top",
  },
  readOnlyInput: {
    opacity: 0.6,
  },
  characterCount: {
    fontSize: 12,
    textAlign: "right",
    marginTop: 4,
  },
  privacySection: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
  },
  settingDescription: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  verifiedStatus: {
    fontSize: 12,
    fontWeight: "600",
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    marginRight: 10,
    alignItems: "center",
  },
  cancelButtonText: {
    fontWeight: "bold",
    fontSize: 16,
  },
  saveButton: {
    flex: 1,
    backgroundColor: "#007AFF",
    paddingVertical: 12,
    borderRadius: 8,
    marginLeft: 10,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
  disabledButton: {
    backgroundColor: "#ccc",
  },
  settingsScroll: {
    maxHeight: 400,
  },
  settingItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  settingIcon: {
    fontSize: 20,
    marginRight: 15,
  },
  settingText: {
    fontSize: 16,
    fontWeight: "500",
  },
  settingArrow: {
    fontSize: 20,
    fontWeight: "bold",
  },
  closeButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },
  closeButtonText: {
    fontWeight: "bold",
    fontSize: 16,
  },
  deleteButton: {
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  deleteButtonDisabled: {
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  deleteIcon: {
    fontSize: 14,
    color: "#fff",
  },
  courseCard: {
    marginHorizontal: 10,
    marginVertical: 8,
    borderRadius: 12,
    backgroundColor: "#fff",
    overflow: "hidden",
  },
  courseHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    paddingBottom: 10,
  },
  courseUserAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#E0F2F1",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    overflow: "hidden",
  },
  courseAvatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 20,
  },
  courseAvatarText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000",
  },
  courseUserInfo: {
    flex: 1,
  },
  courseInstructorName: {
    fontSize: 16,
    fontWeight: "600",
  },
  courseTime: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  courseContent: {
    paddingHorizontal: 15,
    paddingBottom: 15,
  },
  courseTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
  },
  courseThumbnail: {
    width: "100%",
    height: 180,
    borderRadius: 8,
    marginBottom: 10,
    resizeMode: "cover",
  },
  courseVideoContainer: {
    position: "relative",
  },
  videoOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
    borderRadius: 8,
  },
  videoIcon: {
    fontSize: 40,
    color: "#fff",
  },
  courseDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  courseDetailsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: 5,
  },
  courseDetail: {
    fontSize: 13,
    color: "#666",
    marginRight: 10,
    marginBottom: 5,
  },
  courseActions: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  actionItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 20,
  },
  actionCount: {
    fontSize: 14,
    marginLeft: 6,
  },
  achievementCard: {
    marginHorizontal: 10,
    marginVertical: 8,
    borderRadius: 12,
    backgroundColor: "#fff",
    padding: 15,
  },
  achievementName: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 5,
  },
  achievementDescription: {
    fontSize: 14,
    marginBottom: 10,
  },
  achievementDate: {
    fontSize: 12,
    fontStyle: "italic",
    textAlign: "right",
  },
  achievementHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  achievementIcon: {
    marginRight: 10,
  },
  playlistCard: {
    marginHorizontal: 10,
    marginVertical: 8,
    borderRadius: 12,
    backgroundColor: "#fff",
    overflow: "hidden",
  },
  playlistHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
  },
  playlistThumbnail: {
    position: "relative",
    marginRight: 12,
  },
  playlistThumbnailImage: {
    width: 120,
    height: 90,
    borderRadius: 8,
    backgroundColor: "#f0f0f0",
  },
  emptyPlaylistThumbnail: {
    width: 120,
    height: 90,
    borderRadius: 8,
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    justifyContent: "center",
  },
  courseCountBadge: {
    position: "absolute",
    bottom: 4,
    right: 4,
    backgroundColor: "rgba(0,0,0,0.7)",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  courseCountText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#fff",
  },
  playlistInfo: {
    flex: 1,
  },
  playlistName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  playlistDescription: {
    fontSize: 14,
    marginBottom: 8,
    lineHeight: 18,
  },
  playlistMeta: {
    gap: 4,
  },
  playlistStats: {
    fontSize: 12,
  },
  playlistPrivacy: {
    fontSize: 12,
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
  commentInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: "#fff",
    marginRight: 8,
    fontSize: 14,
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
});

export default Profile;