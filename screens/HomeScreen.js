import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, Dimensions, KeyboardAvoidingView, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import FontAwesome from "react-native-vector-icons/FontAwesome";
import { BURL } from '@env';
import { request, PERMISSIONS, RESULTS } from 'react-native-permissions';

const { width } = Dimensions.get("window");

const HomeScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const [username, setUsername] = useState("");
  const [userId, setUserId] = useState("");
  const [loading, setLoading] = useState(false);
  const [gameId, setGameId] = useState("");
  const [gameCode, setGameCode] = useState("");
  const [btnLoading, setBtnLoading] = useState(false);

  const [open, setOpen] = useState(false);
  const slideAnim = useRef(new Animated.Value(-width * 0.7)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  const openSidebar = () => {
    setOpen(true);
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(overlayAnim, {
        toValue: 0.5,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeSidebar = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -width * 0.7,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(overlayAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => setOpen(false));
  };

  const getToken = async () => {
    const stored_username = await AsyncStorage.getItem("ttrek_username");
    const stored_userId = await AsyncStorage.getItem("ttrek_userId");

    setUsername(stored_username);
    setUserId(stored_userId);
  }

  useEffect(() => {
    getToken();
  }, []);

  const requestLocationPermission = async () => {
    try {
      const permission = PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;

      const result = await request(permission);

      if (result === RESULTS.GRANTED) {
        console.log("Location permission granted");
      } else {
        Toast.show({
          type: 'error',
          text1: 'Location permission is required.'
        })
      }
    } catch (err) {
      console.warn(err);
    }
  };

  useEffect(() => {
    requestLocationPermission();
  }, []);

  const handleLogout = () => {
    setLoading(true);
    setTimeout(async () => {
      try {
        await AsyncStorage.removeItem('ttrek_username');
        await AsyncStorage.removeItem('ttrek_userId');
        navigation.replace("LoginScreen");
      } finally {
        setLoading(false);
      }
    }, 1000);
  };

  const handleJoinGame = async () => {
    if (!gameId || !gameCode) {
      Toast.show({
        type: 'error',
        text1: 'Game Id and Game Code are required.'
      })
      return;
    }
    setBtnLoading(true)
    try {
      const response = await fetch(`${BURL}/api/handle-join-game`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ gameId, gameCode, username })
      });
      const data = await response.json();

      if (data.success === true) {
        if (data.error) {
          if (data.error === "User is the host.") {
            Toast.show({
              type: 'success',
              text1: 'Game joined as a Host.'
            });
          }
          if (data.error === "User already is in this game.") {
            Toast.show({
              type: 'success',
              text1: 'Game joined successfully.'
            });
          }
        } else {
          Toast.show({
            type: 'success',
            text1: 'Game joined successfully.'
          });
        }
        navigation.navigate("GameScreen", { gData: data.game, username: username });
      }
      if (data.error === "Invalid Credentials") {
        Toast.show({
          type: 'error',
          text1: "Invalid Credentials."
        });
      }
    } catch (error) {
      console.log(error);
      Toast.show({
        type: "error",
        text1: "An error occurred."
      });
    } finally {
      setBtnLoading(false)
    }
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 10 }]}>
      <StatusBar hidden />
      <Animated.View
        style={[
          styles.sidebar,
          { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 20 },
          { transform: [{ translateX: slideAnim }] },
        ]}
      >
        <View>
          <View style={{ display: 'flex', flexDirection: "row", alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: 'InstrumentSerif-Regular', fontSize: 30, color: "#f7fff8" }}>Treasure Trek</Text>
            <TouchableOpacity onPress={closeSidebar}>
              <FontAwesome name="close" color={"#f7fff8"} size={28} />
            </TouchableOpacity>
          </View>
          <View style={{ borderBottomWidth: 1, paddingBottom: 10, marginBottom: 10, borderBottomColor: "#f7fff822" }}></View>
          <View style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
            <TouchableOpacity style={{ padding: 15, backgroundColor: "#15201e", borderRadius: 10 }} activeOpacity={0.6} onPress={() => { navigation.navigate('MyGamesScreen', { username: username }) }}>
              <Text style={{ fontFamily: "Lexend-Regular", fontSize: 16, color: '#f7fff8' }}>My Games</Text>
            </TouchableOpacity>
          </View>
        </View>
        <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <TouchableOpacity style={{ paddingVertical: 12, paddingHorizontal: 20, borderRadius: 12, backgroundColor: '#15201e', alignSelf: 'flex-start' }} activeOpacity={0.6} onPress={handleLogout} disabled={loading}>
            <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Medium", fontSize: 14 }}>Logout</Text>
          </TouchableOpacity>
          {loading && (
            <ActivityIndicator size={30} color="#f7fff8" />
          )}
        </View>
      </Animated.View>

      <KeyboardAwareScrollView contentContainerStyle={[styles.secondContainer, { flexGrow: 1 }]} enableOnAndroid={true}
        keyboardShouldPersistTaps="handled">
        <View style={{ position: 'absolute', top: 0, width: "100%", display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <TouchableOpacity onPress={openSidebar}>
            <FontAwesome name="bars" color={"#f7fff8"} size={24} />
          </TouchableOpacity>
          <Text style={{ fontFamily: "Lexend-Medium", fontSize: 18, color: "#f7fff8" }}>{username}</Text>
        </View>
        <Text style={{ fontFamily: "InstrumentSerif-Regular", color: "#f7fff8", fontSize: 34 }}>Ready for the Adventure?</Text>

        <View style={{ marginTop: 20, alignItems: 'stretch', width: 250 }}>
          <TouchableOpacity style={{ backgroundColor: "#f7fff8", paddingVertical: 12, paddingHorizontal: 20, borderRadius: 10, alignItems: 'center' }} activeOpacity={0.6} onPress={() => { navigation.navigate("NewGameScreen", { username }) }}>
            <Text style={{ color: "#203430", fontFamily: "Lexend-Medium", fontSize: 15 }}>Host New Game</Text>
          </TouchableOpacity>
          <Text style={{ fontFamily: 'InstrumentSerif-Regular', fontSize: 12, color: "#f7fff8", marginTop: 10, marginBottom: 10, alignSelf: 'center' }}>-----------  OR  -----------</Text>
          <TextInput placeholder="Enter Game Id..." style={{ borderWidth: 1, borderColor: "#f7fff880", paddingHorizontal: 15, borderRadius: 10, fontFamily: "Lexend-Regular", color: "#f7fff8" }} placeholderTextColor={"#f7fff8bb"} value={gameId} onChangeText={setGameId} />
          <TextInput placeholder="Enter Game Code..." style={{ borderWidth: 1, borderColor: "#f7fff880", paddingHorizontal: 15, borderRadius: 10, fontFamily: "Lexend-Regular", color: "#f7fff8", marginTop: 10 }} placeholderTextColor={"#f7fff8bb"} value={gameCode} onChangeText={setGameCode} />
          <TouchableOpacity style={{ marginTop: 10, paddingVertical: 12, paddingHorizontal: 20, backgroundColor: "#f7fff8", borderRadius: 10, alignItems: 'center', opacity: btnLoading ? 0.7 : 1 }} activeOpacity={0.6} disabled={btnLoading} onPress={handleJoinGame}>
            <Text style={{ color: "#203430", fontFamily: "Lexend-Medium", fontSize: 15 }}>Join Game</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAwareScrollView>

      {open && (
        <Pressable style={StyleSheet.absoluteFill} onPress={closeSidebar}>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: "black", opacity: overlayAnim },
            ]}
          />
        </Pressable>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#203430",
  },
  secondContainer: {
    flex: 1,
    width: '85%',
    alignSelf: "center",
    alignItems: 'center',
    justifyContent: "center",
  },
  sidebar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: width * 0.7,
    backgroundColor: "#203430",
    padding: 30,
    display: 'flex',
    flexDirection: "column",
    justifyContent: 'space-between',
    zIndex: 10,
  }
});

export default HomeScreen;