import React, { useState } from "react";
import { Image, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "react-native-vector-icons/Ionicons"
import { launchCamera, launchImageLibrary } from "react-native-image-picker";
import Toast from "react-native-toast-message";
import { CommonActions, useNavigation } from "@react-navigation/native";
import { BURL } from '@env';

const ObjectFoundScreen = ({ route }) => {
    const { description, riddle, objectId, gameId, username, objPoints } = route.params;
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const [photo, setPhoto] = useState(null);
    const [isPicking, setIsPicking] = useState(false);
    const [loading, setLoading] = useState(false);

    const pickFromLibrary = async () => {
        if (isPicking) return;
        setIsPicking(true);

        try {
            const res = await launchImageLibrary({
                mediaType: "photo",
                selectionLimit: 1,
                quality: 0.8,
            });

            if (!res.didCancel && !res.errorCode) {
                const uri = res.assets?.[0]?.uri;
                if (uri) setPhoto(uri);
            }
        } catch (e) {
            console.error("❌ Picker error:", e);
        } finally {
            setIsPicking(false);
        }
    };

    const handleCapture = () => {
        launchCamera(
            {
                mediaType: "photo",
                cameraType: "back",
                saveToPhotos: false, // don’t save to gallery unless you want to
                quality: 0.8,
            },
            (response) => {
                if (response.didCancel) {
                    console.log("User cancelled camera");
                } else if (response.errorCode) {
                    console.error("Camera error: ", response.errorMessage);
                } else {
                    const uri = response.assets[0].uri;
                    console.log("📸 Captured image URI:", uri);
                    setPhoto(uri);
                }
            }
        );
    };

    const handlePhotoSubmit = async (photoUri) => {
        setLoading(true)
        try {
            const formData = new FormData();
            formData.append("file", {
                uri: photoUri,
                type: "image/jpeg",
                name: "upload.jpg",
            });
            formData.append("description", description);
            formData.append("riddle", riddle);

            const response = await fetch(`${BURL}/api/verify-found-object`, {
                method: "POST",
                body: formData,
            });

            if (!response.ok) throw new Error(`Upload failed: ${response.status}`);
            const verification = await response.json();
            console.log(verification);
            
            if (!verification.match) {
                Toast.show({ type: 'error', text1: 'Object verification failed.' });
                return;
            }

            const updateResponse = await fetch(`${BURL}/api/found-object`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ gameId, objectId, username, objPoints })
            });

            const data2 = await updateResponse.json();
            if (data2.success) {
                Toast.show({ type: 'success', text1: 'Object found successfully.' });

                navigation.dispatch(
                    CommonActions.reset({
                        index: 2,
                        routes: [
                            { name: "HomeScreen" },
                            { name: "MyGamesScreen", params: { username } },
                            { name: "GameScreen", params: { gData: data2.game, username } },
                        ],
                    })
                );
            }

        } catch (err) {
            console.error("❌ handlePhotoSubmit failed:", err);
            Toast.show({ type: 'error', text1: 'An error occurred. Try again.' });
        } finally {
            setLoading(false)
        }
    };


    return (
        <View style={[styles.container, { paddingTop: insets.top + 10 }]}>
            <StatusBar hidden />
            <View style={{ display: 'flex', flexDirection: 'row', alignItems: "center", gap: 10, width: "90%", alignSelf: 'center' }}>
                <TouchableOpacity onPress={() => { navigation.goBack() }}>
                    <Ionicons name="arrow-back" color={"#f7fff8"} size={24} />
                </TouchableOpacity>
                <Text style={{ fontFamily: "Lexend-Medium", fontSize: 26, color: "#f7fff8" }}>Found Object</Text>
            </View>
            <View style={styles.secondContainer}>
                <Text style={{ fontFamily: 'Lexend-Regular', color: "#f7fff8", marginTop: 20, fontSize: 14, textAlign: 'center', marginBottom: 20 }}>You need to verify the object using an image.</Text>
                <View style={{ width: 300, height: 300, backgroundColor: "#15201e", alignSelf: 'center', borderRadius: 10 }}>
                    <Image
                        source={{ uri: photo }}
                        style={styles.preview}
                        resizeMode="contain"
                    />
                </View>
                {photo ? (
                    <View style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <TouchableOpacity style={{ backgroundColor: "#15201e", padding: 15, borderRadius: 10, alignItems: 'center' }} onPress={() => { setPhoto(null) }}>
                            <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Medium" }}>Remove Image</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={{ backgroundColor: "#15201e", padding: 15, borderRadius: 10, alignItems: 'center', opacity: loading ? 0.6 : 1 }} onPress={() => { handlePhotoSubmit(photo) }} disabled={loading}>
                            <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Medium" }}>Submit Image</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <TouchableOpacity style={{ backgroundColor: "#15201e", padding: 15, borderRadius: 10, alignItems: 'center' }} onPress={handleCapture}>
                            <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Medium" }}>Capture an Image</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={{ backgroundColor: "#15201e", padding: 15, borderRadius: 10, alignItems: 'center' }} onPress={pickFromLibrary}>
                            <Text style={{ color: "#f7fff8", fontFamily: "Lexend-Medium" }}>Upload an Image</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#203430"
    },
    secondContainer: {
        flex: 1,
        width: "85%",
        alignSelf: 'center'
    },
    preview: {
        width: 300,
        height: 300,
        borderRadius: 10,
    },
})

export default ObjectFoundScreen;