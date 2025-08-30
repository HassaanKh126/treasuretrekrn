import { useNavigation } from "@react-navigation/native";
import React, { useState } from "react";
import { KeyboardAvoidingView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { BURL } from '@env';

const RegisterScreen = () => {
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();

    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);

    function isValidEmail(email) {
        const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return regex.test(email);
    }

    const handleRegister = async () => {
        if (username.trim() === "" || email.trim() === "" || password.trim() === "") {
            Toast.show({
                type: "error",
                text1: "All fields are required."
            });
            return;
        }
        if (!isValidEmail(email)) {
            Toast.show({
                type: "error",
                text1: "Please enter a valid email."
            });
            return;
        }
        if (password.length < 8) {
            Toast.show({
                type: "error",
                text1: "Password must be at least 8 characters."
            });
            return;
        }
        setLoading(true);
        try {
            const response = await fetch(`${BURL}/api/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ username, email, password })
            });
            const data = await response.json();
            if (data.error === "Username already exists.") {
                Toast.show({
                    type: "error",
                    text1: "Username already exists."
                });
            }
            if (data.error === "Email already exists.") {
                Toast.show({
                    type: 'error',
                    text1: 'An account with this email already exists.'
                })
            }
            if (data.success === true) {
                Toast.show({
                    type: "success",
                    text1: "User registered successfully."
                });
                setUsername("");
                setEmail("");
                setPassword("");
                setTimeout(() => {
                    navigation.goBack();
                }, 500);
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
                <Text style={{ fontFamily: "InstrumentSerif-Regular", fontSize: 42 }}>Treasure Trek</Text>
                <Text style={{ fontFamily: "Lexend-Regular", fontSize: 26 }}>Register</Text>

                <View style={{ marginTop: 20 }}>
                    <Text style={{ fontFamily: "Lexend-Regular", fontSize: 14, marginLeft: 5, marginBottom: 5 }}>Username:</Text>
                    <TextInput placeholder="Username..." placeholderTextColor={"#20343099"} style={{ padding: 10, borderWidth: 2, borderColor: "#203430", borderRadius: 15, fontFamily: "Lexend-Regular", marginBottom: 10, color: "#203430" }} value={username} onChangeText={setUsername} />
                    <Text style={{ fontFamily: "Lexend-Regular", fontSize: 14, marginLeft: 5, marginBottom: 5 }}>Email:</Text>
                    <TextInput placeholder="Email..." placeholderTextColor={"#20343099"} style={{ padding: 10, borderWidth: 2, borderColor: "#203430", borderRadius: 15, fontFamily: "Lexend-Regular", marginBottom: 10, color: "#203430" }} value={email} onChangeText={setEmail} />
                    <Text style={{ fontFamily: "Lexend-Regular", fontSize: 14, marginLeft: 5, marginBottom: 5 }}>Password:</Text>
                    <TextInput placeholder="Password..." placeholderTextColor={"#20343099"} style={{ padding: 10, borderWidth: 2, borderColor: "#203430", borderRadius: 15, fontFamily: "Lexend-Regular", marginBottom: 10, color: "#203430" }} value={password} onChangeText={setPassword} secureTextEntry />
                </View>
                <TouchableOpacity style={{ backgroundColor: loading ? "#203430dd" : "#203430", padding: 10, borderRadius: 15, alignItems: 'center', marginTop: 5, marginBottom: 10 }} activeOpacity={0.9} onPress={handleRegister} disabled={loading}>
                    <Text style={{ fontFamily: "Lexend-Medium", fontSize: 16, color: "#f7fff8" }}>Register</Text>
                </TouchableOpacity>
                <TouchableOpacity style={{ alignItems: "center" }} activeOpacity={0.5} onPress={() => { navigation.goBack() }}>
                    <Text style={{ fontFamily: "Lexend-Regular", fontSize: 13 }}>Already have an account? <Text style={{ fontFamily: "Lexend-Medium" }}>Log in.</Text></Text>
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

export default RegisterScreen;