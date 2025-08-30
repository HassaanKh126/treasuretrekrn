import Slider from "@react-native-community/slider";
import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useRef, useState } from "react";
import { StatusBar, StyleSheet, Text, TouchableOpacity, View, Animated, TextInput, ScrollView } from "react-native";
import MapView, { Circle, Marker } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import Ionicons from 'react-native-vector-icons/Ionicons'
import { request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { BURL } from '@env';

const getDistance = (lat1, lon1, lat2, lon2) => {
  const toRad = (v) => (v * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
    Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const GameSetupScreen = ({ route }) => {
  const { gameId, username } = route.params;

  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const [gameData, setGameData] = useState();
  const [radius, setRadius] = useState(500);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [objectMarker, setObjectMarker] = useState(null);
  const [objectRadius, setObjectRadius] = useState(100);
  const [objectDescription, setObjectDescription] = useState("")
  const [objectPoints, setObjectPoints] = useState(0)
  const [placeDescription, setPlaceDescription] = useState("")

  const fadeAnim = useRef(new Animated.Value(1)).current;
  const fadeAnimObjectMarker = useRef(new Animated.Value(0)).current;


  const fadeOut = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  };

  const fadeIn = () => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  };

  const getGameData = async () => {
    if (gameId) {
      const response = await fetch(`${BURL}/api/get-game-data`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ gameId: gameId })
      });
      const data = await response.json();
      console.log(data);

      if (data.success === true) {
        setGameData(data.game);
      }
    }
  }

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
    getGameData()
  }, [gameId])

  const handleAddCache = async () => {
    if (!objectDescription || !objectPoints || !placeDescription) {
      Toast.show({
        type: "error",
        text1: "All fields are required."
      });
      return;
    }
    fadeOut()
    setTimeout(() => {
      setStep(1)
      fadeIn()
    }, 250);
  }

  const handleMapPress = (e) => {
    const { latitude, longitude } = e.nativeEvent.coordinate;
    const distance = getDistance(
      gameData.gameRegion.latitude,
      gameData.gameRegion.longitude,
      latitude,
      longitude
    );

    if (distance <= radius) {
      setObjectMarker({ latitude, longitude });
      Animated.timing(fadeAnimObjectMarker, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();
    } else {
      Toast.show({
        type: "error",
        text1: "Location must be inside the game area!",
      });
    }
  };

  const handleAddObject = async () => {
    setLoading(true)
    try {
      const response = await fetch(`${BURL}/api/handle-add-object`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ gameId: gameId, objectDescription, objectPoints, placeDescription, longitude: objectMarker.longitude, latitude: objectMarker.latitude, objectRadius })
      });
      const data = await response.json();
      console.log(data);
      if (data.success === true) {
        Toast.show({
          type: 'success',
          text1: 'Object added successfully.'
        })
        setGameData(data.updatedGame);
        fadeOut();
        setObjectDescription("");
        setObjectMarker(null);
        setObjectPoints("");
        setPlaceDescription("");
        setTimeout(() => {
          setStep(0);
          fadeIn();
        }, 250)
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const handleViewObjects = () => {
    fadeOut();
    setTimeout(() => {
      setStep(2);
      fadeIn();
    }, 250);
  }

  const handleRemoveObject = async (oid) => {
    const response = await fetch(`${BURL}/api/handle-remove-object`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ gameId: gameId, objectId: oid })
    });
    const data = await response.json();
    console.log(data);
    if (data.success === true) {
      console.log(data.updatedGame);
      setGameData(data.updatedGame);
    }
  }

  const handleBackButton = () => {
    if (step === 0) {
      navigation.goBack();
    }
    if (step === 1) {
      fadeOut()
      setTimeout(() => {
        setStep(0);
        fadeIn();
      }, 250);
    }
    if (step === 2) {
      fadeOut()
      setTimeout(() => {
        setStep(0);
        fadeIn();
      }, 250)
    }
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 10 }]}>
      <StatusBar hidden />
      <View style={styles.secondContainer}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <TouchableOpacity activeOpacity={0.6} onPress={handleBackButton}>
            <Ionicons name="arrow-back" color={"#f7fff8"} size={32} />
          </TouchableOpacity>
          <Text style={{ fontFamily: "InstrumentSerif-Regular", color: "#f7fff8", fontSize: 36 }}>Game Setup</Text>
        </View>

        {step === 0 && (
          <KeyboardAwareScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', marginTop: 10, marginBottom: insets.top + 10 }} enableOnAndroid={true}
            keyboardShouldPersistTaps="handled">
            <Animated.View style={{ opacity: fadeAnim }}>
              {gameData && (
                <View>
                  <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Medium", fontSize: 15 }}>Game Id: {gameData.gameId}</Text>
                  <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Medium", fontSize: 15 }}>Game Code: {gameData.gameCode}</Text>
                </View>
              )}
              <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Medium", fontSize: 20, marginTop: 20 }}>Add Hidden Objects</Text>
              <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Regular", fontSize: 13, marginTop: 2 }}>Add objects for the participants to find</Text>
              <View style={{ backgroundColor: "#15201e", paddingVertical: 25, paddingHorizontal: 20, borderRadius: 15, marginTop: 15 }}>
                <Text style={{ fontFamily: "Lexend-Regular", fontSize: 13, color: "#f7fff8", marginLeft: 5, marginBottom: 7 }}>Object Description:</Text>
                <TextInput placeholder="A transparent umbrella..." style={{ fontFamily: "Lexend-Regular", fontSize: 14, padding: 10, borderWidth: 1, borderRadius: 10, borderColor: "#f7fff7cc", color: "#f7fff8" }} placeholderTextColor={"#f7fff880"} value={objectDescription} onChangeText={setObjectDescription} />
                <Text style={{ fontFamily: "Lexend-Regular", fontSize: 13, color: "#f7fff8", marginLeft: 5, marginBottom: 7, marginTop: 15 }}>Object Points:</Text>
                <TextInput placeholder="4" keyboardType="numeric" style={{ fontFamily: "Lexend-Regular", fontSize: 14, padding: 10, borderWidth: 1, borderRadius: 10, borderColor: "#f7fff7cc", color: "#f7fff8" }} placeholderTextColor={"#f7fff880"} value={objectPoints} onChangeText={setObjectPoints} />
                <Text style={{ fontFamily: "Lexend-Regular", fontSize: 13, color: "#f7fff8", marginLeft: 5, marginBottom: 7, marginTop: 15 }}>Place Description:</Text>
                <TextInput placeholder="In the car's trunk..." style={{ fontFamily: "Lexend-Regular", fontSize: 14, padding: 10, borderWidth: 1, borderRadius: 10, borderColor: "#f7fff7cc", color: "#f7fff8" }} placeholderTextColor={"#f7fff880"} value={placeDescription} onChangeText={setPlaceDescription} />
              </View>

              <TouchableOpacity style={{ backgroundColor: '#15201e', alignItems: 'center', marginTop: 10, paddingVertical: 15, borderRadius: 15, marginBottom: 10 }} activeOpacity={0.8} onPress={handleAddCache}>
                <Text style={{ fontSize: 15, fontFamily: "Lexend-Medium", color: "#e8f2e9" }}>Next</Text>
              </TouchableOpacity>
              {gameData && (
                <View style={{ marginBottom: 30 }}>
                  <Text style={{ fontFamily: "Lexend-Regular", fontSize: 15, color: "#e8f2e9" }}>Added Hidden Objects: <Text style={{ fontFamily: "Lexend-Bold" }}>{gameData.gameObjects.length}</Text></Text>
                  <TouchableOpacity style={{ backgroundColor: '#15201e', alignItems: 'center', marginTop: 10, paddingVertical: 15, borderRadius: 15, marginBottom: 10 }} activeOpacity={0.8} onPress={handleViewObjects}>
                    <Text style={{ fontSize: 15, fontFamily: "Lexend-Medium", color: "#e8f2e9" }}>View Added Objects</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={{ backgroundColor: "#15201e", padding: 15, borderRadius: 10, alignItems: 'center', opacity: loading ? 0.6 : 1 }} activeOpacity={0.7} onPress={() => { navigation.replace("GameScreen", { gData: gameData, username }) }}>
                    <Text style={{ fontFamily: 'Lexend-Medium', color: "#f7fff8" }}>Start Game</Text>
                  </TouchableOpacity>
                </View>
              )}
            </Animated.View>
          </KeyboardAwareScrollView>
        )}
        {step === 1 && (
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <View>
              <Text style={{ fontFamily: "Lexend-Regular", color: "#f7fff8", marginBottom: 5, fontSize: 18 }}>Object Location Radius:</Text>
              <Text style={{ fontFamily: "Lexend-Regular", color: "#f7fff8", marginBottom: 10, fontSize: 12 }}>Tap within the circle to set the object location radius:</Text>
            </View>
            {gameData && (
              <MapView
                style={{ width: "100%", height: 250 }}
                initialRegion={{
                  latitude: gameData.gameRegion.latitude,
                  longitude: gameData.gameRegion.longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
                customMapStyle={[
                  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
                  { featureType: "transit", elementType: "labels", stylers: [{ visibility: "off" }] }
                ]}
                scrollEnabled={true}
                zoomEnabled={true}
                rotateEnabled={false}
                pitchEnabled={false}
                onPress={handleMapPress}
              >
                <Circle
                  center={{ latitude: gameData.gameRegion.latitude, longitude: gameData.gameRegion.longitude }}
                  radius={radius}
                  strokeColor="#34554e"
                  fillColor="#34554e30"
                />

                {objectMarker && (
                  <Circle
                    center={objectMarker}
                    radius={objectRadius}
                    strokeColor="#51a392"
                    fillColor="#51a39240"
                  />
                )}
              </MapView>
            )}
            <Animated.View style={{ opacity: fadeAnimObjectMarker }}>
              <Text style={{ fontFamily: "Lexend-Medium", fontSize: 15, color: "#f7fff8", marginBottom: 5, marginTop: 20 }}>Game Radius: {objectRadius}m</Text>
              <Slider
                style={{ width: "100%", height: 40 }}
                minimumValue={20}
                maximumValue={100}
                step={10}
                thumbTintColor="#51a392"
                value={objectRadius}
                onValueChange={setObjectRadius}
                minimumTrackTintColor="#51a392"
                maximumTrackTintColor="#000000"
              />
              <TouchableOpacity style={{ padding: 15, borderRadius: 10, backgroundColor: "#15201e", alignItems: 'center', marginTop: 10, marginBottom: 10, opacity: loading ? 0.7 : 1 }} onPress={handleAddObject} disabled={!objectMarker || loading}>
                <Text style={{ fontFamily: "Lexend-Regular", color: "#f7fff8" }}>Add Object</Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        )}
        {step === 2 && (
          <ScrollView contentContainerStyle={{ flexGrow: 1, marginTop: 20 }} showsVerticalScrollIndicator={false}>
            <Animated.View style={{ flex: 1, opacity: fadeAnim, gap: 10 }}>
              {gameData && gameData.gameObjects?.length > 0 ? gameData.gameObjects?.map((object, index) => {
                return (
                  <View key={index} style={{ padding: 20, backgroundColor: "#15201e", borderRadius: 15, position: 'relative' }}>
                    <TouchableOpacity style={{ position: "absolute", top: 0, right: 0, backgroundColor: "#e7f0e8", paddingVertical: 8, paddingHorizontal: 14, borderTopRightRadius: 15, borderBottomLeftRadius: 15 }} activeOpacity={0.7} onPress={() => { handleRemoveObject(object._id) }}>
                      <Text style={{ fontFamily: "Lexend-Medium", fontSize: 12, color: "#203430" }}>Remove</Text>
                    </TouchableOpacity>
                    <Text style={{ color: "#f7fff8", fontFamily: "Lexend-SemiBold", fontSize: 18, marginBottom: 5, textDecorationLine: 'underline' }}>{object.objectDescription}</Text>
                    <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Medium", fontSize: 16, marginBottom: 2 }}>Position: {Math.floor(object.latitude * 10000) / 10000}, {Math.floor(object.longitude * 10000) / 10000}</Text>
                    <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Medium", fontSize: 16, marginBottom: 2 }}>Points: {object.objectPoints}</Text>
                    <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Medium", fontSize: 16, marginBottom: 2 }}>Place Description: {object.placeDescription}</Text>
                  </View>
                )
              }) : (
                <View>
                  <Text>No objects added yet.</Text>
                </View>
              )}
            </Animated.View>
          </ScrollView>
        )}
      </View>
    </View >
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
    alignSelf: 'center',
    justifyContent: 'center',
  }
});

export default GameSetupScreen;