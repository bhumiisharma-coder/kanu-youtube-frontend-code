"use client"

import { useState } from "react"
import { View, TouchableOpacity, Alert } from "react-native"
import Icon from "react-native-vector-icons/MaterialIcons"
import AddCourseToPlaylist from "./addtoplaylist"

const CoursePlaylistButton = ({
  courseId,
  courseTitle,
  courseThumbnail,
  instructorName,
  duration,
  price,
  size = 24,
  color = "#666",
  style = {},
}) => {
  const [showModal, setShowModal] = useState(false)

  const handlePress = () => {
    if (!courseId) {
      Alert.alert("Error", "Course information not available")
      return
    }
    setShowModal(true)
  }

  const courseData = {
    _id: courseId,
    title: courseTitle,
    thumbnailUrl: courseThumbnail,
    instructorName: instructorName,
    duration: duration,
    price: price,
  }

  return (
    <View style={style}>
      <TouchableOpacity
        onPress={handlePress}
        style={{
          padding: 8,
          borderRadius: 20,
          backgroundColor: "rgba(0,0,0,0.1)",
        }}
        activeOpacity={0.7}
      >
        <Icon name="playlist-add" size={size} color={color} />
      </TouchableOpacity>

      <AddCourseToPlaylist visible={showModal} onClose={() => setShowModal(false)} course={courseData} />
    </View>
  )
}

export default CoursePlaylistButton
