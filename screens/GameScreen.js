import { CommonActions, useFocusEffect, useNavigation } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import { PermissionsAndroid, Platform, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import MapView, { Circle } from "react-native-maps";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Progress from "react-native-progress";
import Geolocation from "react-native-geolocation-service";
import Ionicons from "react-native-vector-icons/Ionicons";
import Toast from "react-native-toast-message";
import { io } from "socket.io-client";
import Clipboard from "@react-native-clipboard/clipboard";
import { BURL } from '@env';
import { PERMISSIONS, request, RESULTS } from "react-native-permissions";

const socket = io(`${BURL}`);

const GameScreen = ({ route }) => {
  const { gData, username } = route.params;

  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const [gameData, setGameData] = useState(gData);
  const [loading, setLoading] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [activeRiddle, setActiveRiddle] = useState(null);
  const [userInGameRadius, setUserInGameRadius] = useState(false);
  const [activeObject, setActiveObject] = useState(null);
  const [endingGame, setEndingGame] = useState(false)
  const [leaving, setLeaving] = useState(false)

  const handleLeave = async () => {
    setLeaving(true);
    try {
      const response = await fetch(`${BURL}/api/handle-leave-game`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ username, gameId: gameData._id })
      });
      const data = await response.json();
      if (data.success === true) {
        navigation.dispatch(
          CommonActions.reset({
            index: 0,
            routes: [
              { name: "HomeScreen" },
            ],
          })
        );
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLeaving(false);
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
    if (!gameData?._id) return; // wait until we have an id

    socket.emit("joinGame", gameData._id);

    const handler = (updatedGame) => {
      setGameData(updatedGame);
    };

    socket.on("gameUpdate", handler);

    return () => {
      socket.off("gameUpdate", handler);
    };
  }, [gameData?._id]);

  const getDistance = (lat1, lon1, lat2, lon2) => {
    const toRad = (v) => (v * Math.PI) / 180;
    const R = 6371000; // meters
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

  const handleEndGame = async (req, res) => {
    setEndingGame(true);
    try {
      const response = await fetch(`${BURL}/api/end-game`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ gameId: gameData._id })
      });
      const data = await response.json();
      if (data.success === true) {
        setGameData(data.game);
      }
    } catch (error) {
      console.log(error);
      Toast.show({ type: 'error', text1: 'An error occurred, Try Again.' })
    } finally {
      setEndingGame(false);
    }
  }

  useEffect(() => {
    const watchId = Geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserLocation({ latitude, longitude });

        let insideAny = false;

        gameData?.gameObjects.filter(obj => obj.status !== "found").forEach((obj, idx) => {
          const dist = getDistance(
            latitude,
            longitude,
            obj.latitude,
            obj.longitude
          );

          if (dist < obj.objectRadius) {
            insideAny = true;

            setActiveRiddle({
              object: obj.objectRiddle,
              place: obj.placeRiddle,
            });
            setActiveObject(obj)
          }
        });

        if (!insideAny) {
          setActiveRiddle(null);
        }
        const gamedist = getDistance(
          latitude,
          longitude,
          gameData?.gameRegion.latitude,
          gameData?.gameRegion.longitude
        );

        if (gamedist < gameData?.gameRegion.radius) {
          setUserInGameRadius(true);
        } else {
          setUserInGameRadius(false);
        }
      },
      (err) => console.log("❌ Geolocation error:", err),
      { enableHighAccuracy: true, distanceFilter: 0 }
    );

    return () => Geolocation.clearWatch(watchId);
  }, []);




  const handleHostGame = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BURL}/api/handle-host-game`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ gameId: gameData._id }),
      });
      const data = await response.json();
      if (data.success === true) {
        setGameData(data.game);
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  }

  const handleStartGame = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BURL}/api/handle-start-game`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ gameId: gameData._id })
      });
      const data = await response.json();
      if (data.success === true) {
        setGameData(data.game);
      }
    } catch (error) {
      console.log(error);
    }
  }

  const handleEditGame = (gid) => {
    navigation.navigate("GameSetupScreen", { gameId: gid, username });
  }

  const handleInviteParticipants = () => {
    Clipboard.setString(`Game Id:  ${gameData.gameId}\nGame Code:  ${gameData.gameCode}`);
    Toast.show({
      type: "success",
      text1: "Copied game invitation data for participants."
    })
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + 10 }]}>
      <StatusBar hidden />
      {gameData && (username !== gameData.host_username ? (
        <View style={styles.secondContainer}>
          <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <TouchableOpacity onPress={() => { navigation.goBack(); }}>
              <Ionicons name="arrow-back" size={24} color={"#f7fff8"} />
            </TouchableOpacity>
            <Text style={{ color: "#f7fff8", fontFamily: "Lexend-SemiBold", fontSize: 32 }}>{gameData.gameName}</Text>
          </View>
          {gameData.status === "created" && (
            <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Regular", fontSize: 13, marginTop: 10 }}>The game is currently being prepared.</Text>
          )}
          {gameData.status === "hosted" && (
            <View style={{ marginTop: 20 }}>
              <Text style={{ fontFamily: "Lexend-Medium", color: "#f7fff8", fontSize: 18, marginBottom: 10 }}>Participants:</Text>
              <View style={{ padding: 20, backgroundColor: "#15201e", borderRadius: 10, display: 'flex', flexDirection: "column", gap: 10, marginBottom: 20 }}>
                {gameData.participants.length > 0 ? gameData.participants.map((p, index) => {
                  return (
                    <View key={index} style={{ display: 'flex', flexDirection: "row", alignItems: 'center' }}>
                      <Text style={{ fontFamily: "Lexend-Regular", color: "#f7fff8" }}>{index + 1}. </Text>
                      <Text style={{ fontFamily: "Lexend-Medium", color: "#f7fff8" }}> {p.pname}</Text>
                    </View>
                  );
                }) : (
                  <View>
                    <Text style={{ fontFamily: "Lexend-Regular", fontSize: 13, color: "#f7fff8" }}>No Participants Yet.</Text>
                  </View>
                )}
              </View>

              <Text style={{ fontFamily: "Lexend-Regular", fontSize: 13, color: "#f7fff8", textAlign: 'center' }}>Waiting for the host to start the game...</Text>
              <TouchableOpacity style={{ marginTop: 10, backgroundColor: "#15201e", padding: 15, borderRadius: 10, opacity: leaving ? 0.6 : 1 }} onPress={handleLeave} disabled={leaving}>
                <Text style={{ fontFamily: "Lexend-Medium", fontSize: 14, color: "#f7fff8", textAlign: 'center' }}>Leave Game</Text>
              </TouchableOpacity>
            </View>
          )}
          {gameData.status === "started" && (
            <View>
              <Text style={{ fontFamily: "Lexend-Regular", fontSize: 16, color: "#f7fff8", marginTop: 10, marginBottom: 10 }}>The Game is in Progress!</Text>
              {gameData && (
                <MapView style={{ width: "100%", height: 300 }}
                  initialRegion={{
                    latitude: gameData.gameRegion.latitude,
                    longitude: gameData.gameRegion.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                  }}
                  showsUserLocation={true}
                  showsMyLocationButton={true}
                  customMapStyle={[
                    { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
                    { featureType: "transit", elementType: "labels", stylers: [{ visibility: "off" }] }
                  ]}>
                  <Circle
                    center={{ latitude: gameData.gameRegion.latitude, longitude: gameData.gameRegion.longitude }}
                    radius={gameData.gameRegion.radius}
                    strokeColor="#34554e"
                    fillColor="#34554e30"
                  />
                  {gameData.gameObjects.filter(obj => obj.status !== "found").map((obj, index) => {
                    return (
                      <Circle
                        key={index}
                        center={{ latitude: obj.latitude, longitude: obj.longitude }}
                        radius={obj.objectRadius}
                        strokeColor="#51a392"
                        fillColor="#51a39240"
                      />
                    )
                  })}
                </MapView>
              )}
              <View style={{ marginTop: 10 }}>
                {!userInGameRadius && (
                  <Text style={{ fontFamily: "Lexend-Medium", fontSize: 13, color: "#f7fff8" }}>You have gone out of the game radius.</Text>
                )}
                {userInGameRadius && !activeRiddle && (
                  <Text style={{ fontFamily: "Lexend-Medium", fontSize: 13, color: "#f7fff8" }}>Move towards the object radius to get the object and place riddles.</Text>
                )}
                {activeRiddle && (
                  <View style={{ marginTop: 10 }}>
                    <Text style={{ fontFamily: "Lexend-Regular", fontSize: 13, color: "#f7fff8" }}><Text style={{ fontFamily: "Lexend-SemiBold" }}>Object Riddle:</Text> {activeRiddle.object}</Text>
                    <Text style={{ fontFamily: "Lexend-Regular", fontSize: 13, color: "#f7fff8" }}><Text style={{ fontFamily: "Lexend-SemiBold" }}>Place Riddle:</Text> {activeRiddle.place}</Text>
                    <TouchableOpacity style={{ backgroundColor: "#15201e", padding: 12, alignItems: 'center', borderRadius: 10, marginTop: 10 }} onPress={() => { navigation.navigate("ObjectFoundScreen", { description: activeObject.objectDescription, riddle: activeRiddle.object, objectId: activeObject._id, gameId: gameData._id, username, objPoints: activeObject.objectPoints }) }}>
                      <Text style={{ fontFamily: "Lexend-Medium", fontSize: 14, color: "#f7fff8" }}>Object Found</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
              <View>
                <Text style={{ fontFamily: "Lexend-Medium", fontSize: 15, color: "#f7fff8", marginTop: 10, marginBottom: 5 }}>Points: {gameData.participants.find(p => p.pname === username).ppoints}</Text>
              </View>
              <View>
                <Text style={{ fontFamily: "Lexend-Medium", color: "#f7fff8", fontSize: 16, marginBottom: 10 }}>Objects Found: {gameData.gameObjects.filter(obj => obj.status === "found").length}/{gameData.gameObjects.length}</Text>
                <View style={{ width: '99%', alignSelf: 'center' }}>
                  <Progress.Bar
                    progress={gameData.gameObjects.filter(obj => obj.status === "found").length / gameData.gameObjects.length}
                    width={null}
                    height={8}
                    color="#f7fff8"
                  />
                </View>
                <View style={{ marginTop: 15, display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {gameData.gameObjects.filter(obj => obj.status === "found") && gameData.gameObjects.filter(obj => obj.status === "found").length > 0 ? gameData.gameObjects.filter(obj => obj.status === "found").map((obj, index) => {
                    return (
                      <View key={index} style={{ padding: 15, backgroundColor: "#15201e", borderRadius: 10, display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text style={{ fontFamily: "Lexend-Regular", color: "#f7fff8" }}>{index + 1}. {obj.objectDescription}</Text>
                        <Text style={{ fontFamily: "Lexend-Regular", color: "#f7fff8" }}>{obj.objectPoints} Points</Text>
                      </View>
                    )
                  }) : (
                    <View>
                      <Text style={{ fontFamily: "Lexend-Medium", fontSize: 14, color: "#f7fff8" }}>No Objects Found Yet.</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          )}
          {gameData.status === "finished" && (
            <View style={{ marginTop: 10 }}>
              <Text style={{ fontFamily: "Lexend-Medium", color: "#f7fff8", fontSize: 16 }}>Game Finished.</Text>
              <Text style={{ fontFamily: "Lexend-Medium", color: "#f7fff8", fontSize: 24 }}>Leaderboard</Text>
              <ScrollView contentContainerStyle={{ backgroundColor: "#15201e", marginTop: 10, padding: 20, borderRadius: 10 }}>
                {gameData.participants.sort((a, b) => b.ppoints - a.ppoints).map((p, index) => {
                  return (
                    <View key={index} style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ fontFamily: "Lexend-Medium", color: "#f7fff8", fontSize: 16 }}>{index + 1}. {p.pname}</Text>
                      <Text style={{ fontFamily: "Lexend-Medium", color: "#f7fff8", fontSize: 16 }}>{p.ppoints} Points</Text>
                    </View>
                  )
                })}
              </ScrollView>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.secondContainer}>
          <Text style={{ color: "#f7fff8", fontFamily: "Lexend-SemiBold", fontSize: 32 }}>{gameData.gameName}</Text>
          <View style={{ marginTop: 10, width: 140, marginBottom: 10 }}>
            <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Regular", fontSize: 13 }}>Game Id:</Text>
              <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Regular", fontSize: 13 }}>{gameData.gameId}</Text>
            </View>
            <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Regular", fontSize: 13 }}>Game Code:</Text>
              <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Regular", fontSize: 13 }}>{gameData.gameCode}</Text>
            </View>
          </View>
          {gameData.status === "created" && (
            <View style={{ marginTop: 30 }}>
              <Text style={{ fontFamily: "Lexend-Regular", fontSize: 13, color: "#f7fff8", marginBottom: 6 }}>Add or Remove hidden objects to find.</Text>
              <TouchableOpacity style={{ backgroundColor: "#15201e", padding: 15, borderRadius: 10, alignItems: 'center', marginBottom: 15 }} activeOpacity={0.7} onPress={() => { handleEditGame(gameData._id) }}>
                <Text style={{ fontFamily: 'Lexend-Medium', color: "#f7fff8" }}>Edit Objects</Text>
              </TouchableOpacity>
              <Text style={{ fontFamily: "Lexend-Regular", fontSize: 13, color: "#f7fff8", marginBottom: 6 }}>Start the game to add participants.</Text>
              <TouchableOpacity style={{ backgroundColor: "#15201e", padding: 15, borderRadius: 10, alignItems: 'center', opacity: loading ? 0.6 : 1 }} activeOpacity={0.7} onPress={handleHostGame} disabled={loading}>
                <Text style={{ fontFamily: 'Lexend-Medium', color: "#f7fff8" }}>Start Game</Text>
              </TouchableOpacity>
            </View>
          )}
          {gameData.status === "hosted" && (
            <View style={{ marginTop: 30 }}>
              <Text style={{ fontFamily: "Lexend-Medium", color: "#f7fff8", fontSize: 18, marginBottom: 10 }}>Participants:</Text>
              <View style={{ padding: 20, backgroundColor: "#15201e", borderRadius: 10, display: 'flex', flexDirection: "column", gap: 10, marginBottom: 20 }}>
                {gameData.participants.length > 0 ? gameData.participants.map((p, index) => {
                  return (
                    <View key={index} style={{ display: 'flex', flexDirection: "row", alignItems: 'center' }}>
                      <Text style={{ fontFamily: "Lexend-Regular", color: "#f7fff8" }}>{index + 1}. </Text>
                      <Text style={{ fontFamily: "Lexend-Medium", color: "#f7fff8" }}> {p.pname}</Text>
                    </View>
                  );
                }) : (
                  <View>
                    <Text style={{ fontFamily: "Lexend-Regular", fontSize: 13, color: "#f7fff8" }}>No Participants Yet.</Text>
                    <Text style={{ fontFamily: "Lexend-Regular", fontSize: 13, color: "#f7fff8" }}>Need at least 2 participants to start.</Text>
                  </View>
                )}
              </View>

              <TouchableOpacity style={{ backgroundColor: "#15201e", padding: 15, borderRadius: 10, alignItems: 'center', marginBottom: 10 }} activeOpacity={0.7} onPress={handleInviteParticipants}>
                <Text style={{ fontFamily: 'Lexend-Medium', color: "#f7fff8" }}>Invite Participants</Text>
              </TouchableOpacity>
              <TouchableOpacity style={{ backgroundColor: "#15201e", padding: 15, borderRadius: 10, alignItems: 'center', opacity: gameData.participants.length < 2 ? 0.6 : 1 }} activeOpacity={0.7} onPress={(handleStartGame)} disabled={gameData.participants.length < 2}>
                <Text style={{ fontFamily: 'Lexend-Medium', color: "#f7fff8" }}>Let's Play</Text>
              </TouchableOpacity>
            </View>
          )}
          {gameData.status === "started" && (
            <View>
              <Text style={{ fontFamily: "Lexend-Regular", fontSize: 16, color: "#f7fff8", marginTop: 10, marginBottom: 10 }}>The Game is in Progress!</Text>
              {gameData && (
                <MapView style={{ width: "100%", height: 300 }}
                  initialRegion={{
                    latitude: gameData.gameRegion.latitude,
                    longitude: gameData.gameRegion.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                  }}
                  showsUserLocation={true}
                  showsMyLocationButton={true}
                  customMapStyle={[
                    { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
                    { featureType: "transit", elementType: "labels", stylers: [{ visibility: "off" }] }
                  ]}>
                  <Circle
                    center={{ latitude: gameData.gameRegion.latitude, longitude: gameData.gameRegion.longitude }}
                    radius={gameData.gameRegion.radius}
                    strokeColor="#34554e"
                    fillColor="#34554e30"
                  />
                  {gameData.gameObjects.map((obj, index) => {
                    return (
                      <Circle
                        key={index}
                        center={{ latitude: obj.latitude, longitude: obj.longitude }}
                        radius={obj.objectRadius}
                        strokeColor="#51a392"
                        fillColor="#51a39240"
                      />
                    )
                  })}
                </MapView>
              )}
              <View style={{ marginTop: 10 }}>
                {activeRiddle && (
                  <View>
                    <Text style={{ fontFamily: "Lexend-Regular", fontSize: 13, color: "#f7fff8" }}>You are in the object radius, but let the participants find the object.</Text>
                  </View>
                )}
              </View>
              <View>
                <Text style={{ fontFamily: "Lexend-Medium", color: "#f7fff8", fontSize: 16, marginTop: 10, marginBottom: 10 }}>Objects Found: {gameData.gameObjects.filter(obj => obj.status === "found").length}/{gameData.gameObjects.length}</Text>
                <View style={{ width: '99%', alignSelf: 'center' }}>
                  <Progress.Bar
                    progress={gameData.gameObjects.filter(obj => obj.status === "found").length / gameData.gameObjects.length}
                    width={null}
                    height={8}
                    color="#f7fff8"
                  />
                </View>
                <View style={{ marginTop: 15, display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {gameData.gameObjects.filter(obj => obj.status === "found") && gameData.gameObjects.filter(obj => obj.status === "found").length > 0 ? gameData.gameObjects.filter(obj => obj.status === "found").map((obj, index) => {
                    return (
                      <View key={index} style={{ padding: 15, backgroundColor: "#15201e", borderRadius: 10, display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text style={{ fontFamily: "Lexend-Regular", color: "#f7fff8" }}>{index + 1}. {obj.objectDescription}</Text>
                        <Text style={{ fontFamily: "Lexend-Regular", color: "#f7fff8" }}>{obj.objectPoints} Points</Text>
                      </View>
                    )
                  }) : (
                    <View>
                      <Text style={{ fontFamily: "Lexend-Medium", fontSize: 14, color: "#f7fff8" }}>No Objects Found Yet.</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          )}
          {gameData.status === "finished" && (
            <View style={{ marginTop: 10 }}>
              <Text style={{ fontFamily: "Lexend-Medium", color: "#f7fff8", fontSize: 16 }}>Game Finished.</Text>
              <Text style={{ fontFamily: "Lexend-Medium", color: "#f7fff8", fontSize: 24 }}>Leaderboard</Text>
              <ScrollView contentContainerStyle={{ backgroundColor: "#15201e", marginTop: 10, padding: 20, borderRadius: 10 }}>
                {gameData.participants.sort((a, b) => b.ppoints - a.ppoints).map((p, index) => {
                  return (
                    <View key={index} style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ fontFamily: "Lexend-Medium", color: "#f7fff8", fontSize: 16 }}>{index + 1}. {p.pname}</Text>
                      <Text style={{ fontFamily: "Lexend-Medium", color: "#f7fff8", fontSize: 16 }}>{p.ppoints} Points</Text>
                    </View>
                  )
                })}
              </ScrollView>
            </View>
          )}
          {gameData.status === "started" && (
            <View style={{ position: 'absolute', bottom: 5, paddingBottom: insets.bottom + 10 }}>
              <TouchableOpacity style={{ backgroundColor: "#15201e", padding: 10, borderRadius: 10, opacity: endingGame ? 0.6 : 1 }} onPress={handleEndGame} disabled={endingGame}>
                <Text style={{ fontFamily: "Lexend-Medium", color: "#e8f1e9", fontSize: 14 }}>End Game</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#203430",
  },
  secondContainer: {
    flex: 1,
    alignSelf: 'center',
    width: '85%',
  },
});
export default GameScreen;