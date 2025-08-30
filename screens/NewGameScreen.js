import Slider from "@react-native-community/slider";
import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View, Animated } from "react-native";
import MapView, { Circle } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import Ionicons from "react-native-vector-icons/Ionicons"
import Geolocation from "react-native-geolocation-service";
import { BURL } from '@env';
import { PERMISSIONS, request, RESULTS } from "react-native-permissions";

const NewGameScreen = ({ route }) => {
  const { username } = route.params;
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const [gameName, setGameName] = useState("");
  const [gameId, setGameId] = useState("");
  const [gameMode, setGameMode] = useState("");
  const [region, setRegion] = useState(null);
  const [radius, setRadius] = useState(500);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);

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

  useEffect(() => {
    Geolocation.getCurrentPosition(
      (position) => {
        setRegion({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        });
      },
      (error) => {
        console.log(error);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
    );
  }, []);

  const fadeAnim = useRef(new Animated.Value(1)).current;

  const opacity = fadeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });

  const fadeOut = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 500,
      useNativeDriver: true,
    }).start();
  };

  const fadeIn = () => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();
  };

  const handleCreateGame = async () => {
    if (gameName.trim() === "" || gameId.trim() === "") {
      Toast.show({
        type: 'error',
        text1: 'All fields are required.'
      })
      return;
    }
    if (gameName.length < 4) {
      Toast.show({
        type: 'error',
        text1: 'Game name must be at least 4 character.'
      })
      return;
    }
    if (gameId.length < 4) {
      Toast.show({
        type: 'error',
        text1: 'Game Id must be at least 4 character.'
      })
      return;
    }
    setLoading(true);

    try {
      const response = await fetch(`${BURL}/api/handle-create-game`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username: username, gameName, gameId, gameMode, gameLatitude: region.latitude, gameLongitude: region.longitude, gameRadius: radius })
      });
      const data = await response.json();

      if (data.error === "Game id taken.") {
        Toast.show({
          type: 'error',
          text1: 'Game Id already taken.'
        });
        return;
      }
      if (data.success === true) {
        Toast.show({
          type: 'success',
          text1: 'Game created successfully.'
        });
        setGameName("")
        setGameId("")
        setGameMode("")
        navigation.replace('GameSetupScreen', { gameId: data.gid, username })
      }
    } catch (error) {
      console.log(error);
      Toast.show({
        type: 'error',
        text1: 'An error occurred.'
      })
    } finally {
      setLoading(false);
    }
  }

  const goToGameRadius = () => {
    if (!gameName || !gameId || !gameMode) {
      Toast.show({
        type: 'error',
        text1: 'All fields are required.'
      })
      return;
    }
    fadeOut();
    setTimeout(() => {
      setStep(1)
      fadeIn()
    }, 500);
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 10 }]}>
      <StatusBar hidden />
      <KeyboardAvoidingView style={styles.secondContainer} behavior="height">
        {step === 0 && (
          <Animated.View style={{ opacity: fadeAnim }}>
            <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 5 }}>
              <TouchableOpacity onPress={() => { navigation.goBack() }}>
                <Ionicons name="arrow-back" color={"#f7fff8"} size={26} />
              </TouchableOpacity>
              <Text style={{ fontFamily: "InstrumentSerif-Regular", color: "#f7fff8", fontSize: 32 }}>Create a New Game</Text>
            </View>
            <Text style={{ fontFamily: "Lexend-Regular", marginLeft: 5, marginBottom: 7, color: "#f7fff8" }}>Game Name:</Text>
            <TextInput placeholder="Game Name..." style={{ fontFamily: "Lexend-Regular", padding: 10, borderWidth: 1, borderColor: "#f7fff8cc", borderRadius: 10, color: "#f7fff8" }} placeholderTextColor={"#f7fff8bb"} value={gameName} onChangeText={setGameName} />
            <Text style={{ fontFamily: "Lexend-Regular", marginLeft: 5, marginBottom: 7, color: "#f7fff8", marginTop: 20 }}>Game Id:</Text>
            <TextInput placeholder="Game Id... Must be unique, eg: treasure01" style={{ fontFamily: "Lexend-Regular", padding: 10, borderWidth: 1, borderColor: "#f7fff8cc", borderRadius: 10, color: "#f7fff8" }} placeholderTextColor={"#f7fff8bb"} value={gameId} onChangeText={setGameId} />

            <View style={{ display: 'flex', flexDirection: 'column' }}>
              <Text style={{ fontFamily: "Lexend-Regular", marginLeft: 5, marginBottom: 7, color: "#f7fff8", marginTop: 20 }}>Game Mode:</Text>
              <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <TouchableOpacity style={[{ backgroundColor: "#15201e", padding: 10, borderRadius: 10 }, { opacity: gameMode === "Team" ? 1 : 0.5 }]} activeOpacity={0.9} onPress={() => { setGameMode("Team") }}>
                  <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Medium" }}>Team vs Team</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[{ backgroundColor: "#15201e", padding: 10, borderRadius: 10 }, { opacity: gameMode === "Solo" ? 1 : 0.5 }]} activeOpacity={0.9} onPress={() => { setGameMode("Solo") }}>
                  <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Medium" }}>Solo vs Solo</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity style={{ backgroundColor: "#15201e", padding: 15, marginTop: 20, borderRadius: 10, alignItems: 'center', opacity: loading ? 0.5 : 1 }} activeOpacity={0.6} onPress={goToGameRadius} disabled={loading}>
              <Text style={{ fontFamily: "Lexend-Medium", fontSize: 15, color: "#f7fff8" }}>Create Game</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
        {step === 1 && (
          <View>
            <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Medium", fontSize: 18, marginBottom: 2 }}>Game Radius</Text>
            <View style={{ marginBottom: 10 }}>
              <Text style={{ color: "#f7fff8", textAlign: 'left', fontFamily: 'Lexend-Regular', fontSize: 12 }}>The game area will be centered at your location.</Text>
            </View>
            <View style={{ alignItems: "center" }}>
              <MapView
                style={{ width: "100%", height: 300 }}
                showsUserLocation={true}
                showsMyLocationButton={true}
                customMapStyle={[
                  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
                  { featureType: "transit", elementType: "labels", stylers: [{ visibility: "off" }] }
                ]}
                onUserLocationChange={(e) => {
                  if (!region && e.nativeEvent.coordinate) {
                    setRegion({
                      latitude: e.nativeEvent.coordinate.latitude,
                      longitude: e.nativeEvent.coordinate.longitude,
                      latitudeDelta: 0.01,
                      longitudeDelta: 0.01,
                    });
                  }
                }}
                initialRegion={region}
              >
                {region && (
                  <Circle
                    center={{ latitude: region.latitude, longitude: region.longitude }}
                    radius={radius}
                    strokeColor="#34554e"
                    fillColor="#34554e30"
                  />
                )}
              </MapView>
            </View>

            <Animated.View style={{ opacity: fadeAnim }}>
              <Text style={{ fontFamily: "Lexend-Medium", fontSize: 15, color: "#f7fff8", marginBottom: 5, marginTop: 20 }}>Game Radius: {radius}m</Text>
              <Slider
                style={{ width: "100%", height: 40 }}
                minimumValue={100}
                maximumValue={600}
                step={50}
                thumbTintColor="#51a392"
                value={radius}
                onValueChange={setRadius}
                minimumTrackTintColor="#51a392"
                maximumTrackTintColor="#000000"
              />
            </Animated.View>

            <TouchableOpacity style={{ padding: 15, backgroundColor: "#15201e", borderRadius: 10, marginTop: 20, alignItems: 'center', marginBottom: 40, opacity: loading ? 0.7 : 1 }} activeOpacity={0.8} onPress={handleCreateGame} disabled={loading}>
              <Text style={{ fontFamily: "Lexend-Medium", fontSize: 15, color: '#f7fff8' }}>Create Game</Text>
            </TouchableOpacity>
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFillObject,
                { backgroundColor: "#203430", opacity: opacity }
              ]}
            />
          </View>
        )}
      </KeyboardAvoidingView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#203430'
  },
  secondContainer: {
    flex: 1,
    width: '80%',
    alignSelf: "center",
    justifyContent: 'center'
  }
})

export default NewGameScreen;