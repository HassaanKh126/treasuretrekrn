import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useState } from "react";
import { ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "react-native-vector-icons/Ionicons"
import { BURL } from '@env';

const MyGamesScreen = ({ route }) => {
  const { username } = route.params;
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const [hostedGames, setHostedGames] = useState();
  const [participatedGames, setParticipatedGames] = useState();

  const getGames = async () => {
    const response = await fetch(`${BURL}/api/get-my-games`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username })
    });
    const data = await response.json();
    console.log(data);
    setHostedGames(data.hostedGames);
    setParticipatedGames(data.participatedGames);

  }

  useEffect(() => {
    getGames();
  }, []);

  const handleOpenGame = (gameData) => {
    navigation.navigate("GameScreen", { gData: gameData, username });
  }


  return (
    <View style={[styles.container, { paddingTop: insets.top + 10 }]}>
      <StatusBar hidden />
      <View style={styles.secondContainer}>
        <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <TouchableOpacity onPress={() => { navigation.goBack() }}>
            <Ionicons name="arrow-back" color={"#f7fff8"} size={24} />
          </TouchableOpacity>
          <Text style={{ fontFamily: "InstrumentSerif-Regular", fontSize: 32, color: "#f7fff8" }}>My Games</Text>
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={{ fontFamily: "Lexend-SemiBold", fontSize: 20, color: "#f7fff8" }}>Participated Games:</Text>
          <View style={{ marginTop: 10, marginBottom: 30, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {participatedGames && participatedGames.length > 0 ? (participatedGames.map((game, index) => {
              return (
                <View key={index} style={{ backgroundColor: "#f7fff8", padding: 10, borderRadius: 15, width: "100%", alignItems: 'center', alignSelf: 'center' }}>
                  <View style={{ backgroundColor: "#203430", width: '100%', paddingVertical: 40, borderRadius: 10, alignItems: 'center' }}>
                    <Text style={{ fontFamily: "Lexend-Medium", fontSize: 20, color: "#f7fff8" }}>{game.gameName}</Text>
                  </View>
                  <TouchableOpacity style={{ paddingVertical: 12, paddingHorizontal: 15, backgroundColor: "#203430", borderRadius: 10, width: '100%', alignItems: 'center', marginTop: 5 }} activeOpacity={0.8} onPress={() => { handleOpenGame(game) }}>
                    <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Regular", fontSize: 12 }}>Continue</Text>
                  </TouchableOpacity>
                </View>
              )
            })) : (
              <View>
                <Text style={{ fontFamily: "Lexend-Regular", fontSize: 12, color: "#f7fff8" }}>No Participated Games Yet.</Text>
              </View>
            )}
          </View>
          <Text style={{ fontFamily: "Lexend-SemiBold", fontSize: 20, color: "#f7fff8" }}>Hosted Games:</Text>
          <View style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {hostedGames && hostedGames.length > 0 ? (hostedGames.map((game, index) => {
              return (
                <View key={index} style={{ backgroundColor: "#f7fff8", padding: 10, borderRadius: 15, width: "100%", alignItems: 'center', alignSelf: 'center' }}>
                  <View style={{ backgroundColor: "#203430", width: '100%', paddingVertical: 40, borderRadius: 10, alignItems: 'center' }}>
                    <Text style={{ fontFamily: "Lexend-Medium", fontSize: 20, color: "#f7fff8" }}>{game.gameName}</Text>
                  </View>
                  <TouchableOpacity style={{ paddingVertical: 12, paddingHorizontal: 15, backgroundColor: "#203430", borderRadius: 10, width: '100%', alignItems: 'center', marginTop: 5 }} activeOpacity={0.8} onPress={() => { handleOpenGame(game) }}>
                    <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Regular", fontSize: 12 }}>Continue</Text>
                  </TouchableOpacity>
                </View>
              )
            })) : (
              <View>
                <Text style={{ fontFamily: "Lexend-Regular", fontSize: 12, color: "#f7fff8" }}>No Games Hosted Yet.</Text>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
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
    width: "80%",
    alignSelf: "center",
  }
});

export default MyGamesScreen;