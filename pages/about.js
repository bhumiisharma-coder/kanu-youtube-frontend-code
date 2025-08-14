"use client"
import { useEffect, useState } from "react"
import { View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet, Alert, Image } from "react-native"
import axios from "axios"
import { useNavigation } from "@react-navigation/native"
import { getCurrentUserId, getCurrentUserName } from "../utils/getid"
import Icon from "react-native-vector-icons/MaterialCommunityIcons"
import { launchImageLibrary } from "react-native-image-picker"
import CreateGroupModal from "./creategroupmodel" // ✅ Import the new modal component

export default function GroupList() {
  const [groups, setGroups] = useState([])
  const [groupName, setGroupName] = useState("")
  const [groupDescription, setGroupDescription] = useState("")
  const [groupProfilePicture, setGroupProfilePicture] = useState("") // Stores the URL after upload
  const [uploadingImage, setUploadingImage] = useState(false) // ✅ New state for image upload status
  const [currentUserId, setCurrentUserId] = useState(null)
  const [currentUserName, setCurrentUserName] = useState("")
  const [isCreateModalVisible, setCreateModalVisible] = useState(false) // ✅ New state for modal visibility
  const navigation = useNavigation()

  useEffect(() => {
    loadCurrentUser()
    fetchGroups()
  }, [])

  const loadCurrentUser = async () => {
    try {
      const userId = await getCurrentUserId()
      const userName = await getCurrentUserName()
      console.log("📱 GroupList - Loading user:", { userId, userName })
      if (!userId) {
        Alert.alert("Error", "Please login first", [{ text: "OK", onPress: () => navigation.replace("Login") }])
        return
      }
      setCurrentUserId(userId)
      setCurrentUserName(userName || userId)
      console.log("✅ GroupList - User loaded successfully")
    } catch (error) {
      console.error("❌ Error loading user:", error)
      Alert.alert("Error", "Failed to load user data")
    }
  }

  const fetchGroups = async () => {
    try {
      const res = await axios.get("https://kanu-youtube.onrender.com/api/groups")
      setGroups(res.data)
      console.log(`📋 Fetched ${res.data.length} groups`)
      res.data.forEach((group) => {
        console.log(
          `Fetched Group: ${group.name}, Profile Picture: ${group.profilePicture ? group.profilePicture.substring(0, 50) + "..." : "None"}`,
        )
      })
    } catch (err) {
      console.error("❌ Error fetching groups:", err)
      Alert.alert("Error", "Failed to fetch groups")
    }
  }

  // ✅ Function to pick image from gallery
  const pickImage = () => {
    const options = {
      mediaType: "photo",
      quality: 0.8,
      includeBase64: false,
      includeExtra: false,
    }
    launchImageLibrary(options, (response) => {
      if (response.didCancel || response.errorMessage) {
        console.log("Image picking cancelled or error:", response.errorMessage)
        return
      }
      if (response.assets && response.assets[0]) {
        uploadImageViaBackend(response.assets[0])
      }
    })
  }

  // ✅ Function to upload image to backend
  const uploadImageViaBackend = async (asset) => {
    try {
      setUploadingImage(true)
      const formData = new FormData()
      formData.append("image", {
        uri: asset.uri,
        type: asset.type || "image/jpeg",
        name: asset.fileName || `group_profile_${Date.now()}.jpg`,
      })

      console.log("Starting image upload for group profile...")
      const uploadRes = await axios.post("https://kanu-youtube.onrender.com/api/upload/image", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        timeout: 120000, // 2 minutes timeout
      })

      if (uploadRes.data && uploadRes.data.success) {
        setGroupProfilePicture(uploadRes.data.url) // Set the URL received from backend
        Alert.alert("✅ Success", "Group profile image uploaded successfully!")
        console.log("Group profile image URL:", uploadRes.data.url)
      } else {
        throw new Error("Image upload failed")
      }
    } catch (err) {
      console.error("Group profile image upload error:", err)
      let errorMessage = "Could not upload image"
      if (err.code === "ECONNABORTED") {
        errorMessage = "Upload timeout. Try again."
      } else if (err.message.includes("Network Error")) {
        errorMessage = "Network error. Check your internet connection."
      } else if (err.response?.status === 413) {
        errorMessage = "File too large. Try with a smaller image."
      }
      Alert.alert("Upload Failed", errorMessage)
    } finally {
      setUploadingImage(false)
    }
  }

  const handleCreateGroup = async (name, description, profilePicture) => {
    if (!name.trim()) {
      Alert.alert("Error", "Please enter group name")
      return
    }
    if (!currentUserId) {
      Alert.alert("Error", "Please login first")
      return
    }
    // Optional: Add validation for groupProfilePicture if it's mandatory
    // if (!profilePicture) {
    //   Alert.alert("Error", "Please upload a group profile picture");
    //   return;
    // }

    try {
      console.log("Attempting to create group with:", {
        name: name.trim(),
        createdBy: currentUserId,
        profilePicture: profilePicture.trim(), // Send the uploaded URL
        description: description.trim(),
      })
      await axios.post("https://kanu-youtube.onrender.com/api/groups", {
        name: name.trim(),
        createdBy: currentUserId,
        profilePicture: profilePicture.trim(),
        description: description.trim(),
      })
      Alert.alert("✅ Success", "Group created successfully!") // Show success after fetch
      console.log("✅ Group created successfully")
    } catch (err) {
      console.error("❌ Error creating group:", err)
      Alert.alert("Error", "Failed to create group")
    }
  }

  const handleJoinGroup = (groupId, groupName) => {
    if (!currentUserId) {
      Alert.alert("Error", "Please login first")
      return
    }
    console.log(`🚀 Navigating to chat: ${groupName}`)
    navigation.navigate("ChatScreen", {
      groupId,
      groupName,
    })
  }

  const formatTimeAgo = (dateString) => {
    if (!dateString) return ""
    const now = new Date()
    const date = new Date(dateString)
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))

    if (diffInMinutes < 1) return "Just now"
    if (diffInMinutes < 60) return `${diffInMinutes}m`
    const diffInHours = Math.floor(diffInMinutes / 60)
    if (diffInHours < 24) return `${diffInHours}h`
    const diffInDays = Math.floor(diffInHours / 24)
    return `${diffInDays}d`
  }

  const renderItem = ({ item }) => {
    console.log(`Rendering Group: ${item.name}, Profile Picture URL: ${item.profilePicture || "No URL"}`)
    return (
      <TouchableOpacity style={styles.groupCard} onPress={() => handleJoinGroup(item._id, item.name)}>
        <View style={styles.groupIconContainer}>
          {item.profilePicture ? (
            <Image
              source={{ uri: item.profilePicture }}
              style={styles.groupProfileImage}
              onError={(e) => {
                console.log(
                  "Image loading error for group",
                  item.name,
                  ":",
                  e.nativeEvent.error,
                  "URL:",
                  item.profilePicture,
                )
                Alert.alert("Image Load Error", `Failed to load image for ${item.name}. URL: ${item.profilePicture}`)
              }}
            />
          ) : (
            <Icon name="account-group" size={24} color="#007AFF" />
          )}
        </View>
        <View style={styles.groupTextContent}>
          <Text style={styles.groupName}>{item.name}</Text>
          <Text style={styles.groupDescription}>{item.description || "Tap to join and chat"}</Text>
        </View>
        <Text style={styles.groupTimestamp}>{formatTimeAgo(item.createdAt)}</Text>
      </TouchableOpacity>
    )
  }

  if (!currentUserId) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.loadingText}>Loading user data...</Text>
      </View>
    )
  }

  return (
    <View style={styles.mainContainer}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerLeftButton} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Groups</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerRightButton} onPress={() => navigation.navigate("Search")}>
            <Icon name="magnify" size={24} color="#000" />
          </TouchableOpacity>
          {/* ✅ New button to open the modal */}
          <TouchableOpacity style={styles.headerRightButton} onPress={() => setCreateModalVisible(true)}>
            <Icon name="plus-circle-outline" size={24} color="#000" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchBarContainer}>
        <Icon name="magnify" size={20} color="#999" style={styles.searchIcon} />
        <TextInput placeholder="Search" style={styles.searchInput} placeholderTextColor="#999" />
      </View>

      <FlatList
        data={groups}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.groupList}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No groups yet. Create your first group!</Text>
          </View>
        }
      />

      {/* ✅ Create Group Modal */}
      <CreateGroupModal
        isVisible={isCreateModalVisible}
        onClose={() => setCreateModalVisible(false)}
        onCreateSuccess={fetchGroups} // Call fetchGroups to refresh list after creation
        onCreate={handleCreateGroup}
      />
    </View>
  )
}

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
  },
  headerLeftButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#000",
    flex: 1,
    textAlign: "center",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerRightButton: {
    padding: 5,
    marginLeft: 10, // Space between icons
  },
  searchBarContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f0f0f0",
    borderRadius: 10,
    marginHorizontal: 0, // Full width
    marginVertical: 10,
    paddingHorizontal: 20, // Inner padding
    height: 40,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#000",
    paddingVertical: 0,
  },
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#666",
    fontSize: 16,
    fontWeight: "500",
  },
  groupList: {
    paddingHorizontal: 0, // Full width
    paddingBottom: 20,
  },
  groupCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    marginBottom: 8,
    paddingHorizontal: 20, // Add horizontal padding here
    paddingVertical: 15,
    borderRadius: 0,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    shadowColor: undefined, // Remove shadows for flat look
    shadowOffset: undefined,
    shadowOpacity: undefined,
    shadowRadius: undefined,
    elevation: undefined,
  },
  groupIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: "#e0e0e0",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
    overflow: "hidden",
  },
  groupProfileImage: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  groupTextContent: {
    flex: 1,
  },
  groupName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
  groupDescription: {
    fontSize: 13,
    color: "#666",
    marginTop: 2,
  },
  groupTimestamp: {
    fontSize: 12,
    color: "#999",
    marginLeft: 10,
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
})
