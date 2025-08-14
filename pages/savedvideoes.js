import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Alert, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const API_URL = "https://kanu-youtube.onrender.com";

const SavedCoursesScreen = ({ navigation }) => {
  const [savedCourses, setSavedCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState(null);
  const [token, setToken] = useState(null); // State to store the token

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const currentUserId = await AsyncStorage.getItem('userId');
        const userToken = await AsyncStorage.getItem('token'); // Get the token
        
        setUserId(currentUserId);
        setToken(userToken); // Set the token state

        console.log("🔍 SavedCoursesScreen - Fetching data:", {
          currentUserId,
          tokenExists: !!userToken,
          tokenLength: userToken?.length
        });

        if (!currentUserId || !userToken) {
          console.log("❌ SavedCoursesScreen - User not logged in or token missing.");
          Alert.alert("Authentication Required", "Please login to view your saved courses.");
          return;
        }

        // ✅ FIXED: Remove userId from URL and add Authorization header
        const response = await axios.get(`${API_URL}/api/users/saved-courses`, {
          headers: {
            Authorization: `Bearer ${userToken}`,
          },
          timeout: 10000, // 10 second timeout
        });

        console.log("✅ SavedCoursesScreen - API Response:", response.data);

        if (response.data.success) {
          setSavedCourses(response.data.savedCourses);
        } else {
          Alert.alert("Error", response.data.message || "Failed to fetch saved courses.");
        }
      } catch (error) {
        console.error("❌ Error fetching saved courses:", error);
        if (error.response) {
          // Server responded with an error status (e.g., 401, 404, 500)
          const errorMessage = error.response.data?.message || `Server error: ${error.response.status}`;
          console.error("❌ Server error details:", {
            status: error.response.status,
            data: error.response.data,
          });
          if (error.response.status === 401) {
            Alert.alert("Session Expired", "Your session has expired. Please login again.");
            // Clear invalid token and user data
            await AsyncStorage.multiRemove(["token", "userId", "userName", "userEmail"]);
            navigation.navigate('Login'); // Navigate back to login screen
          } else {
            Alert.alert("Error", errorMessage);
          }
        } else if (error.request) {
          // The request was made but no response was received
          Alert.alert("Network Error", "No response from server. Please check your internet connection.");
        } else {
          // Something else happened while setting up the request
          Alert.alert("Error", "An unexpected error occurred. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    };
    
    // Re-fetch data if userId or token changes (e.g., after login/logout)
    fetchData();
  }, [userId, token, navigation]); // Added navigation to dependencies

  const renderCourseItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.courseItem}
      onPress={() => navigation.navigate('VideoPlayer', { 
        videoUrl: item.videoUrl, 
        postData: item 
      })}
    >
      <Image 
        source={{ uri: item.thumbnailUrl }} 
        style={styles.thumbnail} 
        resizeMode="cover"
      />
      <View style={styles.courseInfo}>
        <Text style={styles.courseTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.courseInstructor}>{item.instructorName}</Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading saved courses...</Text>
      </View>
    );
  }

  if (!userId || !token) {
    return (
      <View style={styles.messageContainer}>
        <Text style={styles.messageText}>Please login to view your saved courses.</Text>
        <TouchableOpacity style={styles.loginButton} onPress={() => navigation.navigate('Login')}>
          <Text style={styles.loginButtonText}>Go to Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Saved Courses</Text>
      {savedCourses.length === 0 ? (
        <Text style={styles.emptyText}>No saved courses yet.</Text>
      ) : (
        <FlatList
          data={savedCourses}
          renderItem={renderCourseItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  messageContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  messageText: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  loginButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 8,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 40,
  },
  listContent: {
    paddingBottom: 20,
  },
  courseItem: {
    flexDirection: 'row',
    marginBottom: 15,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  thumbnail: {
    width: 120,
    height: 90,
  },
  courseInfo: {
    flex: 1,
    padding: 10,
    justifyContent: 'center',
  },
  courseTitle: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 5,
    color: '#333',
  },
  courseInstructor: {
    fontSize: 14,
    color: '#666',
  },
});

export default SavedCoursesScreen;
