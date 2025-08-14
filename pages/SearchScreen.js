



"use client"

import { useState, useEffect } from "react"
import { View, Text, TextInput, FlatList, Image, TouchableOpacity, StyleSheet } from "react-native"
import AsyncStorage from "@react-native-async-storage/async-storage"
import axios from "axios"

const SearchScreen = ({ navigation }) => {
  const [searchText, setSearchText] = useState("")
  const [allPosts, setAllPosts] = useState([])
  const [filteredPosts, setFilteredPosts] = useState([])
  const [searchHistory, setSearchHistory] = useState([])

  useEffect(() => {
    fetchAllPosts()
    loadSearchHistory()
  }, [])

  const fetchAllPosts = async () => {
    try {
      const res = await axios.get("https://kanu-youtube.onrender.com/api/posts/")
      setAllPosts(res.data.posts || [])
    } catch (error) {
      console.error("Failed to fetch posts", error)
    }
  }

  const loadSearchHistory = async () => {
    try {
      const history = await AsyncStorage.getItem("searchHistory")
      if (history) {
        setSearchHistory(JSON.parse(history))
      }
    } catch (err) {
      console.log("Error loading history", err)
    }
  }

  const saveToSearchHistory = async (query) => {
    try {
      let updatedHistory = [query, ...searchHistory.filter((q) => q !== query)]
      if (updatedHistory.length > 10) updatedHistory = updatedHistory.slice(0, 10)
      setSearchHistory(updatedHistory)
      await AsyncStorage.setItem("searchHistory", JSON.stringify(updatedHistory))
    } catch (err) {
      console.log("Error saving to history", err)
    }
  }

  const handleSearch = async () => {
    const query = searchText.trim().toLowerCase()
    if (!query) return

    const filtered = allPosts.filter((post) => {
      return (
        post.caption?.toLowerCase().includes(query) ||
        post.category?.toLowerCase().includes(query) ||
        post.tags?.join(" ").toLowerCase().includes(query)
      )
    })

    setFilteredPosts(filtered)
    await saveToSearchHistory(query)
    setSearchText("")
  }

  const handleDeleteHistoryItem = async (item) => {
    const updated = searchHistory.filter((q) => q !== item)
    setSearchHistory(updated)
    await AsyncStorage.setItem("searchHistory", JSON.stringify(updated))
  }

  const renderPost = ({ item }) => (
    <TouchableOpacity
      onPress={() => {
        if (item.videoUrl) {
          navigation.navigate("VideoPlayer", { videoUrl: item.videoUrl })
        }
      }}
      style={styles.post}
    >
      <Image source={{ uri: item.imageUrl || "https://via.placeholder.com/300" }} style={styles.image} />
      <Text style={styles.caption}>{item.caption}</Text>
      <Text style={styles.category}>{item.category}</Text>
      <Text style={styles.tags}>{item.tags?.join(", ")}</Text>
    </TouchableOpacity>
  )

  const renderHistoryItem = ({ item }) => (
    <View style={styles.historyItem}>
      <TouchableOpacity
        onPress={() => {
          setSearchText(item)
          handleSearch(item)
        }}
      >
        <Text style={styles.historyText}>🔍 {item}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => handleDeleteHistoryItem(item)}>
        <Text style={styles.deleteBtn}>❌</Text>
      </TouchableOpacity>
    </View>
  )

  return (
    <View style={styles.container}>
      <TextInput
        value={searchText}
        onChangeText={setSearchText}
        placeholder="Search by caption, category, or tags"
        style={styles.searchInput}
        onSubmitEditing={handleSearch}
        returnKeyType="search"
      />

      {filteredPosts.length === 0 && searchText === "" && searchHistory.length > 0 && (
        <>
          <Text style={styles.historyHeading}>Recent Searches</Text>
          <FlatList
            data={searchHistory}
            keyExtractor={(item, index) => index.toString()}
            renderItem={renderHistoryItem}
          />
        </>
      )}

      {filteredPosts.length > 0 && (
        <FlatList
          data={filteredPosts}
          keyExtractor={(item) => item._id}
          renderItem={renderPost}
          ListEmptyComponent={<Text style={{ textAlign: "center", marginTop: 20 }}>No matching videos found.</Text>}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 12,
    backgroundColor: "#fff",
  },
  searchInput: {
    borderColor: "#ccc",
    borderWidth: 1,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  post: {
    marginBottom: 15,
    backgroundColor: "#f8f8f8",
    padding: 10,
    borderRadius: 8,
  },
  image: {
    width: "100%",
    height: 180,
    borderRadius: 8,
    marginBottom: 8,
  },
  caption: {
    fontWeight: "bold",
    fontSize: 16,
    color: "#333",
  },
  category: {
    color: "#e50914",
    fontSize: 13,
  },
  tags: {
    fontSize: 12,
    color: "#666",
  },
  historyHeading: {
    fontWeight: "bold",
    fontSize: 16,
    marginBottom: 8,
    color: "#444",
  },
  historyItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomColor: "#eee",
    borderBottomWidth: 1,
  },
  historyText: {
    color: "#444",
    fontSize: 15,
  },
  deleteBtn: {
    fontSize: 16,
    color: "#e50914",
  },
})

export default SearchScreen
