import React, { useState } from "react";
import { useNavigation } from "@react-navigation/native";
import { KeyboardAvoidingView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BURL } from '@env';

const LoginScreen = () => {
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();

    const [email, setEmail] = useState();
    const [password, setPassword] = useState();
    const [loading, setLoading] = useState(false);

    function isValidEmail(email) {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email);
    }

    const handleLogin = async () => {
        if (!email || !password) {
            Toast.show({
                type: 'error',
                text1: 'All fields are required.'
            });
            return;
        }
        if (!isValidEmail(email)) {
            Toast.show({
                type: 'error',
                text1: 'Please enter a valid email.'
            });
            return;
        }
        setLoading(true);
        try {
            const response = await fetch(`${BURL}/api/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ email, password })
            });
            const data = await response.json();
            if (data.message === "No account with this email exist.") {
                Toast.show({
                    type: 'error',
                    text1: 'Account not found.'
                });
            }
            if (data.message === "Password incorrect.") {
                Toast.show({
                    type: 'error',
                    text1: 'Invalid Credentials.'
                });
            }
            if (data.success === true) {
                Toast.show({
                    type: "success",
                    text1: "Login Successful."
                });
                await AsyncStorage.setItem("ttrek_username", data.user.username);
                await AsyncStorage.setItem("ttrek_userId", data.user.userId);
                navigation.replace("HomeScreen");
            }
        } catch (error) {
            console.log(error);
        } finally {
            setLoading(false);
        }
    }

    return (
        <View style={[styles.container, { paddingTop: insets.top + 10 }]}>
            <StatusBar hidden />
            <KeyboardAvoidingView style={styles.secondContainer} behavior="height">
                <Text style={{ fontFamily: "InstrumentSerif-Regular", fontSize: 50 }}>Treasure Trek</Text>
                <Text style={{ fontFamily: "Lexend-Regular", fontSize: 26 }}>Login</Text>

                <View style={{ marginTop: 20 }}>
                    <Text style={{ fontFamily: "Lexend-Regular", fontSize: 14, marginLeft: 5, marginBottom: 5 }}>Email:</Text>
                    <TextInput placeholder="Email..." placeholderTextColor={"#20343099"} style={{ padding: 10, borderWidth: 2, borderColor: "#203430", borderRadius: 15, fontFamily: "Lexend-Regular", marginBottom: 10, color: "#203430" }} value={email} onChangeText={setEmail} />
                    <Text style={{ fontFamily: "Lexend-Regular", fontSize: 14, marginLeft: 5, marginBottom: 5 }}>Password:</Text>
                    <TextInput placeholder="Password..." placeholderTextColor={"#20343099"} style={{ padding: 10, borderWidth: 2, borderColor: "#203430", borderRadius: 15, fontFamily: "Lexend-Regular", marginBottom: 10, color: "#203430" }} secureTextEntry value={password} onChangeText={setPassword} />
                </View>
                <TouchableOpacity style={{ backgroundColor: loading ? "#203430dd" : "#203430", padding: 10, borderRadius: 15, alignItems: 'center', marginBottom: 15 }} activeOpacity={0.9} onPress={handleLogin} disabled={loading}>
                    <Text style={{ fontFamily: "Lexend-Medium", fontSize: 16, color: "#f7fff8" }}>Login</Text>
                </TouchableOpacity>
                <TouchableOpacity style={{ alignItems: "center" }} activeOpacity={0.5} onPress={() => { navigation.navigate("RegisterScreen") }}>
                    <Text style={{ fontFamily: "Lexend-Regular", fontSize: 13 }}>Don't have an account? <Text style={{ fontFamily: "Lexend-Medium" }}>Sign up.</Text></Text>
                </TouchableOpacity>
            </KeyboardAvoidingView>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#f7fff8",
    },
    secondContainer: {
        flex: 1,
        justifyContent: 'center',
        width: "85%",
        alignSelf: 'center',
    }
});

export default LoginScreen;