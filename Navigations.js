// "use client"
// import { useState, useEffect } from "react"
// import { View, Button, StyleSheet, ActivityIndicator } from "react-native"
// import { NavigationContainer } from "@react-navigation/native"
// import { createBottomTabNavigator } from "@react-navigation/bottom-tabs"
// import { createNativeStackNavigator } from "@react-navigation/native-stack"
// import Icon from "react-native-vector-icons/MaterialCommunityIcons"
// import AsyncStorage from "@react-native-async-storage/async-storage"

// // Screens
// import Signup from "./screens/signup"
// import Login from "./screens/login"
// import Home from "./pages/home"
// import Profile from "./pages/profile"
// import Subscriptions from "./pages/subscriptions"
// import Explore from "./pages/explore"
// import VideoPlayer from "./pages/videoplayer"
// import SearchScreen from "./pages/SearchScreen"
// import ChatScreen from "./pages/chat"
// import GroupList from "./pages/about"
// import SavedVideos from "./pages/savedvideoes"
// import CreateCourseScreen from "./pages/createcourse"
// import ConnectionsListScreen from "./pages/connection"
// import PrivateChatScreen from "./pages/pricatechat"
// import UserProfile from "./pages/userprofile"
// import CoursePlaylistManager from "./pages/courseplaylist"
// import CoursePlaylistView from "./pages/CoursePlaylistView"
// import CreateCoursePlaylist from "./pages/createcourseplaylist"
// import CreatePost from "./pages/createpost"

// const Tab = createBottomTabNavigator()
// const Stack = createNativeStackNavigator()

// const CustomTabBarIcon = ({ name, focused, size }) => {
//   const iconProps = {
//     size: size || 24,
//     color: focused ? "#007AFF" : "#8e8e93",
//   }

//   const icons = {
//     Home: "home",
//     Explore: "compass",
//     Connections: "account-group",
//     Courses: "book-open-variant",
//     Profile: "account",
//   }

//   return <Icon name={icons[name]} {...iconProps} />
// }

// const Tabs = ({ onLogout }) => {
//   const ProfileWithLogout = () => <Profile onLogout={onLogout} />
  
//   return (
//     <Tab.Navigator
//       screenOptions={{
//         tabBarActiveTintColor: "#007AFF",
//         tabBarInactiveTintColor: "#8e8e93",
//         tabBarStyle: {
//           backgroundColor: "#fff",
//           borderTopWidth: 0,
//           height: 60,
//           paddingBottom: 5,
//           paddingTop: 5,
//           shadowColor: "#000",
//           shadowOffset: { width: 0, height: -2 },
//           shadowOpacity: 0.1,
//           shadowRadius: 4,
//           elevation: 5,
//         },
//         tabBarLabelStyle: {
//           fontSize: 12,
//           marginBottom: 4,
//         },
//       }}
//     >
//       <Tab.Screen 
//         name="Home" 
//         component={Home} 
//         options={{
//           headerShown: false,
//           tabBarIcon: ({ focused, size }) => (
//             <CustomTabBarIcon name="Home" focused={focused} size={size} />
//           ),
//         }} 
//       />
//       <Tab.Screen 
//         name="Explore" 
//         component={GroupList} 
//         options={{
//           headerShown: false,
//           tabBarIcon: ({ focused, size }) => (
//             <CustomTabBarIcon name="Explore" focused={focused} size={size} />
//           ),
//         }} 
//       />
//       <Tab.Screen 
//         name="Connections" 
//         component={Explore} 
//         options={{
//           headerShown: false,
//           tabBarIcon: ({ focused, size }) => (
//             <CustomTabBarIcon name="Connections" focused={focused} size={size} />
//           ),
//         }} 
//       />
//       <Tab.Screen 
//         name="Courses" 
//         component={Subscriptions} 
//         options={{
//           headerShown: false,
//           tabBarIcon: ({ focused, size }) => (
//             <CustomTabBarIcon name="Courses" focused={focused} size={size} />
//           ),
//         }} 
//       />
//       <Tab.Screen 
//         name="Profile" 
//         component={ProfileWithLogout}
//         options={{
//           headerShown: false,
//           tabBarIcon: ({ focused, size }) => (
//             <CustomTabBarIcon name="Profile" focused={focused} size={size} />
//           ),
//         }} 
//       />
//     </Tab.Navigator>
//   )
// }

// const Navigation = () => {
//   const [showLogin, setShowLogin] = useState(true)
//   const [isAuthenticated, setIsAuthenticated] = useState(false)
//   const [isLoading, setIsLoading] = useState(true)

//   useEffect(() => {
//     const checkAuthStatus = async () => {
//       try {
//         const token = await AsyncStorage.getItem("userToken")
//         const userName = await AsyncStorage.getItem("userName")
//         const userEmail = await AsyncStorage.getItem("userEmail")
//         const userId = await AsyncStorage.getItem("userId")

//         if (token && userName && userEmail && userId) {
//           console.log("✅ User session restored:", userName)
//           setIsAuthenticated(true)
//         } else {
//           console.warn("⚠️ Incomplete user session")
//           setIsAuthenticated(false)
//         }
//       } catch (error) {
//         console.error("Error checking auth status:", error)
//       } finally {
//         setIsLoading(false)
//       }
//     }

//     checkAuthStatus()
//   }, [])

//   console.log("👤 isAuthenticated status:", isAuthenticated)

//   const handleLogout = async () => {
//     try {
//       await AsyncStorage.multiRemove(["userId", "userToken", "userEmail", "userName"])
//       setIsAuthenticated(false)
//       setShowLogin(true)
//     } catch (error) {
//       console.error("Logout error:", error)
//     }
//   }

//   if (isLoading) {
//     return (
//       <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
//         <ActivityIndicator size="large" />
//       </View>
//     )
//   }

//   if (!isAuthenticated) {
//     return (
//       <View style={{ flex: 1 }}>
//         {showLogin ? (
//           <Login onSuccess={() => setIsAuthenticated(true)} />
//         ) : (
//           <Signup onSuccess={() => setIsAuthenticated(true)} />
//         )}
//         <Button 
//           title={showLogin ? "Go to Signup" : "Go to Login"} 
//           onPress={() => setShowLogin(!showLogin)} 
//         />
//       </View>
//     )
//   }

//   return (
//     <NavigationContainer key={isAuthenticated ? "auth" : "guest"}>
//       <Stack.Navigator>
//         <Stack.Screen name="Tabs" children={() => <Tabs onLogout={handleLogout} />} options={{ headerShown: false }} />
//         <Stack.Screen name="VideoPlayer" component={VideoPlayer} />
//         <Stack.Screen name="Search" component={SearchScreen} />
//         <Stack.Screen name="ChatScreen" component={ChatScreen} />
//         <Stack.Screen name="SavedVideos" component={SavedVideos} />
//         <Stack.Screen name="CreateCourseScreen" component={CreateCourseScreen} />
//         <Stack.Screen name="ConnectionsListScreen" component={ConnectionsListScreen} />
//         <Stack.Screen name="PrivateChatScreen" component={PrivateChatScreen} />
//         <Stack.Screen name="UserProfile" component={UserProfile} />
//         <Stack.Screen name="CreatePostScreen" component={CreatePost} />
//         <Stack.Screen name="CoursePlaylistManager" component={CoursePlaylistManager} />
//         <Stack.Screen name="CreateCoursePlaylist" component={CreateCoursePlaylist} />
//         <Stack.Screen name="CoursePlaylistView" component={CoursePlaylistView} />
//       </Stack.Navigator>
//     </NavigationContainer>
//   )
// }

// export default Navigation



"use client"
import { useState, useEffect } from "react"
import { View, Button, StyleSheet, ActivityIndicator } from "react-native"
import { NavigationContainer } from "@react-navigation/native"
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs"
import { createNativeStackNavigator } from "@react-navigation/native-stack"
import Icon from "react-native-vector-icons/MaterialCommunityIcons"
import AsyncStorage from "@react-native-async-storage/async-storage"

// Screens
import Signup from "./screens/signup"
import Login from "./screens/login"
import Home from "./pages/home"
import Profile from "./pages/profile"
import Subscriptions from "./pages/subscriptions"
import Explore from "./pages/explore"
import VideoPlayer from "./pages/videoplayer"
import SearchScreen from "./pages/SearchScreen"
import ChatScreen from "./pages/chat"
import GroupList from "./pages/about"
import SavedVideos from "./pages/savedvideoes" // Assuming this is the correct path for SavedCoursesScreen
import CreateCourseScreen from "./pages/createcourse"
import ConnectionsListScreen from "./pages/connection"
import PrivateChatScreen from "./pages/pricatechat"
import UserProfile from "./pages/userprofile"
import CoursePlaylistManager from "./pages/courseplaylist"
import CoursePlaylistView from "./pages/CoursePlaylistView"
import CreateCoursePlaylist from "./pages/createcourseplaylist"
import CreatePost from "./pages/createpost"  
import MessagesList from "./pages/messagelist"

const Tab = createBottomTabNavigator()
const Stack = createNativeStackNavigator()

const CustomTabBarIcon = ({ name, focused, size }) => {
  const iconProps = {
    size: size || 24,
    color: focused ? "#007AFF" : "#8e8e93",
  }

  const icons = {
    Home: "home",
    Explore: "compass",
    Connections: "account-group",
    Courses: "book-open-variant",
    Profile: "account",
  }

  return <Icon name={icons[name]} {...iconProps} />
}

const Tabs = ({ onLogout }) => {
  const ProfileWithLogout = () => <Profile onLogout={onLogout} />
  
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: "#007AFF",
        tabBarInactiveTintColor: "#8e8e93",
        tabBarStyle: {
          backgroundColor: "#fff",
          borderTopWidth: 0,
          height: 60,
          paddingBottom: 5,
          paddingTop: 5,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 5,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          marginBottom: 4,
        },
      }}
    >
      <Tab.Screen 
        name="Home"
        component={Home}
        options={{
          headerShown: false,
          tabBarIcon: ({ focused, size }) => (
            <CustomTabBarIcon name="Home" focused={focused} size={size} />
          ),
        }}
      />
      <Tab.Screen 
        name="Explore"
        component={MessagesList}
        options={{
          headerShown: false,
          tabBarIcon: ({ focused, size }) => (
            <CustomTabBarIcon name="Explore" focused={focused} size={size} />
          ),
        }}
      />
      <Tab.Screen 
        name="Connections"
        component={Explore}
        options={{
          headerShown: false,
          tabBarIcon: ({ focused, size }) => (
            <CustomTabBarIcon name="Connections" focused={focused} size={size} />
          ),
        }}
      />
      <Tab.Screen 
        name="Courses"
        component={Subscriptions}
        options={{
          headerShown: false,
          tabBarIcon: ({ focused, size }) => (
            <CustomTabBarIcon name="Courses" focused={focused} size={size} />
          ),
        }}
      />
      <Tab.Screen 
        name="Profile"
        component={ProfileWithLogout}
        options={{
          headerShown: false,
          tabBarIcon: ({ focused, size }) => (
            <CustomTabBarIcon name="Profile" focused={focused} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  )
}

const Navigation = () => {
  const [showLogin, setShowLogin] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        // ✅ FIXED: Check for "token" instead of "userToken"
        const token = await AsyncStorage.getItem("token") // Changed from "userToken"
        const userName = await AsyncStorage.getItem("userName")
        const userEmail = await AsyncStorage.getItem("userEmail")
        const userId = await AsyncStorage.getItem("userId")

        console.log("🔍 Auth status check:", {
          tokenExists: !!token,
          tokenLength: token?.length,
          userName,
          userEmail,
          userId
        })

        if (token && userName && userEmail && userId) {
          console.log("✅ User session restored:", userName)
          setIsAuthenticated(true)
        } else {
          console.warn("⚠️ Incomplete user session - missing:", {
            token: !token,
            userName: !userName,
            userEmail: !userEmail,
            userId: !userId
          })
          setIsAuthenticated(false)
        }
      } catch (error) {
        console.error("❌ Error checking auth status:", error)
        setIsAuthenticated(false)
      } finally {
        setIsLoading(false)
      }
    }

    checkAuthStatus()
  }, [])

  console.log("👤 isAuthenticated status:", isAuthenticated)

  const handleLogout = async () => {
    try {
      console.log("🚪 Logging out user...")
      // ✅ FIXED: Remove "token" instead of "userToken"
      await AsyncStorage.multiRemove(["userId", "token", "userEmail", "userName"]) // Changed from "userToken"
      setIsAuthenticated(false)
      setShowLogin(true)
      console.log("✅ Logout successful")
    } catch (error) {
      console.error("❌ Logout error:", error)
    }
  }

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    )
  }

  if (!isAuthenticated) {
    return (
      <View style={{ flex: 1 }}>
        {showLogin ? (
          <Login onSuccess={() => setIsAuthenticated(true)} />
        ) : (
          <Signup onSuccess={() => setIsAuthenticated(true)} />
        )}
        <Button 
          title={showLogin ? "Go to Signup" : "Go to Login"}
          onPress={() => setShowLogin(!showLogin)}
        />
      </View>
    )
  }

  return (
    <NavigationContainer key={isAuthenticated ? "auth" : "guest"}>
      <Stack.Navigator>
        <Stack.Screen name="Tabs" children={() => <Tabs onLogout={handleLogout} />} options={{ headerShown: false }} />
        <Stack.Screen name="VideoPlayer" component={VideoPlayer} />
        <Stack.Screen name="Search" component={SearchScreen} />
        <Stack.Screen name="ChatScreen" component={ChatScreen} /> 
        <Stack.Screen name="SavedVideos" component={SavedVideos} />
        <Stack.Screen name="CreateCourseScreen" component={CreateCourseScreen} />
        <Stack.Screen name="ConnectionsListScreen" component={ConnectionsListScreen} />
        <Stack.Screen name="PrivateChatScreen" component={PrivateChatScreen} />
        <Stack.Screen name="UserProfile" component={UserProfile} />
        <Stack.Screen name="CreatePostScreen" component={CreatePost} />
        <Stack.Screen name="CoursePlaylistManager" component={CoursePlaylistManager} />
        <Stack.Screen name="CreateCoursePlaylist" component={CreateCoursePlaylist} />
        <Stack.Screen name="CoursePlaylistView" component={CoursePlaylistView} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}

export default Navigation
