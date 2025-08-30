import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Image,
  StatusBar,
  StyleSheet,
  View,
} from "react-native";

const SplashScreen = () => {
  const navigation = useNavigation();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const handleRedirect = async () => {
    const token = await AsyncStorage.getItem("ttrek_username");

    setTimeout(() => {
      if (token) {
        navigation.replace("HomeScreen");
      } else {
        navigation.replace("LoginScreen");
      }
    }, 2000);
  };

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 500,
      useNativeDriver: true,
    }).start();

    handleRedirect();
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar hidden />
      <Animated.Image
        source={require("../assets/logo.png")}
        style={[
          { height: 250, width: 250, opacity: fadeAnim },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f7fff8",
  },
});

export default SplashScreen;