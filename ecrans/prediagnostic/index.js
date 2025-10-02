import React, { useState, useEffect, useMemo } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  TouchableWithoutFeedback,
  Image,
  ActivityIndicator,
} from "react-native";
import Icon from "react-native-vector-icons/MaterialIcons";
import { launchImageLibrary, launchCamera } from "react-native-image-picker";
import axios from "axios";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useNavigation } from "@react-navigation/native";

export function Prediagnostic() {
  const navigation = useNavigation();

  const API = axios.create({
    baseURL: "http://18.169.158.21/api/ia",
    headers: {
      Authorization: `Bearer 16|lTVdq3XlTdF6roHWQnebtoOMjLfWXMMzO5RTt0vk30b68007`,
    },
  });

  const [plusModalVisible, setPlusModalVisible] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);

  const [search, setSearch] = useState("");
  const [chats, setChats] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [maladie, setMaladie] = useState("");

  const [inputText, setInputText] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);

  const [loadingChats, setLoadingChats] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetchChats();
  }, []);

  const fetchChats = async () => {
    try {
      setLoadingChats(true);
      const res = await API.get("/history");
      if (res.data?.statut === 200) setChats(res.data.data || []);
    } catch (err) {
      console.log("Erreur fetchChats", err);
    } finally {
      setLoadingChats(false);
    }
  };

  const fetchMessages = async (chatId) => {
    try {
      setLoadingMessages(true);
      setSelectedChat(chatId);
      const res = await API.get(`/request/${chatId}`);
      if (res.data?.statut === 200) setMessages(res.data.data || []);
      else setMessages([]);
    } catch (err) {
      console.log("Erreur fetchMessages", err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleSend = async () => {
    if (!inputText && !selectedImage) return;

    const formData = new FormData();
    if (selectedImage) {
      formData.append("typeContenu", "fichier");
      formData.append("maladie", maladie);
      formData.append("file", {
        uri: selectedImage.uri,
        name: selectedImage.fileName || "photo.jpg",
        type: selectedImage.type || "image/jpeg",
      });
    } else {
      formData.append("typeContenu", "texte");
      formData.append("message", inputText);
    }
    if (selectedChat) formData.append("listediscussionia_id", selectedChat);

    try {
      setSending(true);

      const userMsg = {
        id: Date.now(),
        typeContenu: selectedImage ? "fichier" : "texte",
        appartenance: "user",
        contenu: selectedImage ? { lien: selectedImage.uri } : { message: inputText },
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);

      const res = await API.post("/request/send", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      console.log(formData);

      if (res.data?.success) {
        if (!selectedChat && res.data.discussion_id) setSelectedChat(res.data.discussion_id);

        if (res.data.ia_response) {
          const iaMsg = {
            id: Date.now() + 1,
            typeContenu: "texte",
            appartenance: "ia",
            contenu: { message: JSON.stringify(res.data.ia_response) },
            created_at: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, iaMsg]);
        }
      }
      setInputText("");
      setSelectedImage(null);
    } catch (err) {
      console.log("Erreur envoi", err);
    } finally {
      setSending(false);
    }
  };

  const [imageSourceModal, setImageSourceModal] = useState(false);
  const [selectedMaladie, setSelectedMaladie] = useState("");

  const handleMaladieSelection = (type) => {
    setSelectedMaladie(type);
    setPlusModalVisible(false);
    setImageSourceModal(true);
  };

  const pickImageFromGallery = () => {
    setImageSourceModal(false);
    setMaladie(selectedMaladie);
    launchImageLibrary({ mediaType: "photo" }, (res) => {
      if (!res.didCancel && !res.errorCode) setSelectedImage(res.assets[0]);
    });
  };

  const takePhoto = () => {
    setImageSourceModal(false);
    setMaladie(selectedMaladie);
    launchCamera({ mediaType: "photo" }, (res) => {
      if (!res.didCancel && !res.errorCode) setSelectedImage(res.assets[0]);
    });
  };

  const filteredChats = useMemo(() => {
    if (!search.trim()) return chats;
    return chats.filter((c) => c.title?.toLowerCase().includes(search.toLowerCase()));
  }, [search, chats]);

  const showWelcomeMessage = messages.length === 0;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack('accueil')}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Image 
            source={require('../../assets/images/logo.jpg')} 
            style={styles.headerLogo}
            resizeMode="contain"
          />
          <Text style={styles.headerTitle}>Mokine IA</Text>
        </View>
        <TouchableOpacity onPress={() => setSidebarVisible(true)} style={styles.menuButton}>
          <Icon name="menu" size={28} color="#1B5E3C" />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      {showWelcomeMessage ? (
        <View style={styles.welcomeContainer}>
          <View style={styles.welcomeIconContainer}>
            <MaterialCommunityIcons name="robot-outline" size={80} color="#1B5E3C" />
          </View>
          <Text style={styles.welcomeText}>Comment puis-je vous aider ?</Text>
          <Text style={styles.welcomeSubtext}>
            Choisissez un modèle d'analyse
          </Text>
        </View>
      ) : (
        <ScrollView style={styles.chatContainer} contentContainerStyle={styles.chatContent}>
          {loadingMessages ? (
            <ActivityIndicator size="large" color="#1B5E3C" style={styles.loader} />
          ) : (
            messages?.map((msg) => (
              <View
                key={msg.id}
                style={[
                  styles.messageBubble,
                  msg.appartenance === "ia" ? styles.leftBubble : styles.rightBubble,
                ]}
              >
                {msg.typeContenu === "texte" ? (() => {
                  let iaResponse = msg?.contenu?.message;
                  if (iaResponse && typeof iaResponse === "string") {
                    try { iaResponse = JSON.parse(iaResponse); } catch { iaResponse = null; }
                  }

                  if (iaResponse?.modele) {
                    const modele = iaResponse.modele;
                    return (
                      <View style={styles.card}>
                        {modele === "pieds" && (
                          <>
                            <View style={styles.cardHeader}>
                              <MaterialCommunityIcons name="foot-print" size={24} color="#1B5E3C" />
                              <Text style={[styles.cardTitle, iaResponse?.result?.title?.toLowerCase() !== "sain" && iaResponse?.result?.title?.toLowerCase() !== "aucune detection" && iaResponse?.result?.title?.toLowerCase() !== "aucune détection" && iaResponse?.result?.title?.toLowerCase() !== "normal" && !iaResponse?.result?.title?.toLowerCase().includes("aucune") && { color: "#D32F2F" }]}>
                                {iaResponse?.result?.title}
                              </Text>
                            </View>
                            <View style={styles.confidenceBadge}>
                              <Text style={styles.confidenceText}>
                                Confiance : {(iaResponse?.confidence * 100)?.toFixed(1)}%
                              </Text>
                            </View>
                            {iaResponse?.result?.text &&
                              Object.entries(iaResponse?.result?.text)?.map(([key, value]) => (
                                <View key={key} style={styles.cardRow}>
                                  <Text style={styles.cardKey}>{key}</Text>
                                  <Text style={styles.cardValue}>{value}</Text>
                                </View>
                              ))}
                          </>
                        )}
                        {modele === "peau" && (
                          <>
                            <View style={styles.cardHeader}>
                              <MaterialCommunityIcons name="hand-heart" size={24} color="#1B5E3C" />
                              <Text style={[styles.cardTitle, iaResponse?.predicted_class?.toLowerCase() !== "sain" && iaResponse?.predicted_class?.toLowerCase() !== "aucune detection" && iaResponse?.predicted_class?.toLowerCase() !== "aucune détection" && iaResponse?.predicted_class?.toLowerCase() !== "normal" && !iaResponse?.predicted_class?.toLowerCase().includes("aucune") && { color: "#D32F2F" }]}>
                                État de la peau : {iaResponse?.predicted_class}
                              </Text>
                            </View>
                            <View style={styles.confidenceBadge}>
                              <Text style={styles.confidenceText}>
                                Confiance : {(iaResponse?.confidence_percent)?.toFixed(2)}%
                              </Text>
                            </View>
                            <View style={styles.cardRow}>
                              <Text style={styles.cardKey}>Message</Text>
                              <Text style={styles.cardValue}>{iaResponse?.explanation?.message}</Text>
                            </View>
                            <View style={styles.cardRow}>
                              <Text style={styles.cardKey}>Conseils</Text>
                              <Text style={styles.cardValue}>{iaResponse?.explanation?.care_tips}</Text>
                            </View>
                            <View style={styles.cardRow}>
                              <Text style={styles.cardKey}>Rassurance</Text>
                              <Text style={styles.cardValue}>{iaResponse?.explanation?.reassurance}</Text>
                            </View>
                          </>
                        )}
                        {modele === "bouche" && (
                          <>
                            <View style={styles.cardHeader}>
                              <MaterialCommunityIcons name="tooth" size={24} color="#1B5E3C" />
                              <Text style={[styles.cardTitle, iaResponse?.details?.diagnostic?.toLowerCase() !== "sain" && iaResponse?.details?.diagnostic?.toLowerCase() !== "aucune detection" && iaResponse?.details?.diagnostic?.toLowerCase() !== "aucune détection" && iaResponse?.details?.diagnostic?.toLowerCase() !== "normal" && !iaResponse?.details?.diagnostic?.toLowerCase().includes("aucune") && { color: "#D32F2F" }]}>
                                Diagnostic : {iaResponse?.details?.diagnostic}
                              </Text>
                            </View>
                            <View style={styles.confidenceBadge}>
                              <Text style={styles.confidenceText}>
                                Confiance : {iaResponse?.confidence?.toFixed(2)}%
                              </Text>
                            </View>
                            <View style={styles.cardRow}>
                              <Text style={styles.cardKey}>Causes</Text>
                              {iaResponse?.details?.causes?.map((c, idx) => (
                                <Text key={idx} style={styles.cardListItem}>• {c}</Text>
                              ))}
                            </View>
                            <View style={styles.cardRow}>
                              <Text style={styles.cardKey}>Conseils</Text>
                              <Text style={styles.cardValue}>{iaResponse?.details?.conseils}</Text>
                            </View>
                            <View style={styles.cardRow}>
                              <Text style={styles.cardKey}>Prévention</Text>
                              {iaResponse?.details?.prevention?.map((p, idx) => (
                                <Text key={idx} style={styles.cardListItem}>• {p}</Text>
                              ))}
                            </View>
                          </>
                        )}

                        <TouchableOpacity
                          style={styles.contactButton}
                          onPress={() => navigation.navigate('veterinaires')}
                        >
                          <MaterialCommunityIcons name="stethoscope" size={20} color="#fff" />
                          <Text style={styles.contactButtonText}>Contacter un vétérinaire</Text>
                        </TouchableOpacity>
                      </View>
                    );
                  } else {
                    return <Text style={styles.messageText}>{msg?.contenu?.message}</Text>;
                  }
                })() : (
                  <Image
                    source={{
                      uri: msg.contenu?.lien?.startsWith("file:")
                        ? msg.contenu?.lien
                        : `http://18.169.158.21/storage/${msg?.contenu?.lien}`,
                    }}
                    style={styles.messageImage}
                  />
                )}
              </View>
            ))
          )}
        </ScrollView>
      )}

      {/* Footer */}
      <View style={styles.footerContainer}>
        
        <View style={styles.footer}>
          {selectedImage && (
            <View style={styles.previewBox}>
              <Image source={{ uri: selectedImage.uri }} style={styles.previewImage} />
              <TouchableOpacity onPress={() => setSelectedImage(null)} style={styles.removeImageButton}>
                <Icon name="close" size={18} color="#fff" />
              </TouchableOpacity>
            </View>
          )}
          <View style={styles.inputContainer}>
            <TouchableOpacity style={styles.plusButton} onPress={() => setPlusModalVisible(true)}>
              <Icon name="add-circle" size={28} color="#1B5E3C" />
            </TouchableOpacity>
            <TextInput
              style={styles.textInput}
              placeholder="Message Mokine IA..."
              value={inputText}
              onChangeText={setInputText}
              placeholderTextColor="#999"
              multiline
            />
            <TouchableOpacity style={styles.sendButton} onPress={handleSend} disabled={sending}>
              {sending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Icon name="send" size={24} color="#fff" />
              )}
              
            </TouchableOpacity>
            
          </View>
          <Text style={styles.disclaimer}>Mokine IA peut faire des erreurs</Text>
        </View>
      </View>

      {/* Modal + */}
      <Modal transparent visible={plusModalVisible} animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setPlusModalVisible(false)}>
          <TouchableWithoutFeedback>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Choisir un modèle d'analyse</Text>
                <TouchableOpacity onPress={() => setPlusModalVisible(false)}>
                  <Icon name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>
              
              <TouchableOpacity style={styles.modalOption} onPress={() => handleMaladieSelection("pieds")}>
                <View style={styles.modalIconContainer}>
                  <MaterialCommunityIcons name="foot-print" size={28} color="#1B5E3C" />
                </View>
                <View style={styles.modalTextContainer}>
                  <Text style={styles.modalOptionTitle}>Analyse des pieds</Text>
                  <Text style={styles.modalOptionDesc}>Détectez les problèmes de sabots</Text>
                </View>
                <Icon name="chevron-right" size={24} color="#ccc" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.modalOption} onPress={() => handleMaladieSelection("peau")}>
                <View style={styles.modalIconContainer}>
                  <MaterialCommunityIcons name="hand-heart" size={28} color="#1B5E3C" />
                </View>
                <View style={styles.modalTextContainer}>
                  <Text style={styles.modalOptionTitle}>Analyse de la peau</Text>
                  <Text style={styles.modalOptionDesc}>Identifiez les maladies cutanées</Text>
                </View>
                <Icon name="chevron-right" size={24} color="#ccc" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.modalOption} onPress={() => handleMaladieSelection("bouche")}>
                <View style={styles.modalIconContainer}>
                  <MaterialCommunityIcons name="tooth" size={28} color="#1B5E3C" />
                </View>
                <View style={styles.modalTextContainer}>
                  <Text style={styles.modalOptionTitle}>Analyse de la bouche</Text>
                  <Text style={styles.modalOptionDesc}>Vérifiez la santé dentaire</Text>
                </View>
                <Icon name="chevron-right" size={24} color="#ccc" />
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>

      {/* Modal Source Image */}
      <Modal transparent visible={imageSourceModal} animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setImageSourceModal(false)}>
          <TouchableWithoutFeedback>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Choisir la source</Text>
                <TouchableOpacity onPress={() => setImageSourceModal(false)}>
                  <Icon name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>
              
              <TouchableOpacity style={styles.modalOption} onPress={takePhoto}>
                <View style={styles.modalIconContainer}>
                  <MaterialCommunityIcons name="camera" size={28} color="#1B5E3C" />
                </View>
                <View style={styles.modalTextContainer}>
                  <Text style={styles.modalOptionTitle}>Prendre une photo</Text>
                  <Text style={styles.modalOptionDesc}>Utilisez l'appareil photo</Text>
                </View>
                <Icon name="chevron-right" size={24} color="#ccc" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.modalOption} onPress={pickImageFromGallery}>
                <View style={styles.modalIconContainer}>
                  <MaterialCommunityIcons name="image" size={28} color="#1B5E3C" />
                </View>
                <View style={styles.modalTextContainer}>
                  <Text style={styles.modalOptionTitle}>Choisir depuis la galerie</Text>
                  <Text style={styles.modalOptionDesc}>Sélectionnez une photo existante</Text>
                </View>
                <Icon name="chevron-right" size={24} color="#ccc" />
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>

      {/* Sidebar */}
      <Modal
        animationType="slide"
        transparent
        visible={sidebarVisible}
        onRequestClose={() => setSidebarVisible(false)}
      >
        <View style={styles.sidebarOverlay}>
          <TouchableWithoutFeedback>
            <View style={styles.sidebar}>
              <View style={styles.sidebarHeader}>
                <Text style={styles.sidebarTitle}>Historique</Text>
                <TouchableOpacity onPress={() => setSidebarVisible(false)}>
                  <Icon name="close" size={24} color="#666" />
                </TouchableOpacity>
              </View>

              {loadingChats ? (
                <ActivityIndicator size="large" color="#1B5E3C" style={{ marginTop: 20 }} />
              ) : (
                <ScrollView showsVerticalScrollIndicator={false}>
                  <TouchableOpacity
                    style={styles.newChatButton}
                    onPress={() => {
                      setSelectedChat(null);
                      setMessages([]);
                      setSidebarVisible(false);
                    }}
                  >
                    <Icon name="add-circle-outline" size={22} color="#1B5E3C" />
                    <Text style={styles.newChatText}>Nouveau chat</Text>
                  </TouchableOpacity>

                  <View style={styles.divider} />

                  {filteredChats?.map((item) => (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.historyItem}
                      onPress={() => {
                        fetchMessages(item.id);
                        setSidebarVisible(false);
                      }}
                    >
                      <MaterialCommunityIcons name="message-text-outline" size={20} color="#666" />
                      <Text style={styles.historyItemText} numberOfLines={1}>
                        {item.title || `${item.date}`}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </View>
          </TouchableWithoutFeedback>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setSidebarVisible(false)} />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FA" },
  header: { 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "center", 
    paddingHorizontal: 16, 
    paddingTop: 50,
    paddingBottom: 16,
    backgroundColor: "#FFFFFF", 
    borderBottomWidth: 1, 
    borderBottomColor: "#E8E8E8",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  headerTitle: { fontSize: 22, fontWeight: "700", color: "#1B5E3C" },
  headerTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerLogo: {
    width: 32,
    height: 32,
  },
  backButton: { 
    backgroundColor: "#1B5E3C", 
    borderRadius: 25, 
    width: 42, 
    height: 42, 
    alignItems: "center", 
    justifyContent: "center",
    elevation: 3,
  },
  menuButton: { 
    width: 42, 
    height: 42, 
    alignItems: "center", 
    justifyContent: "center" 
  },
  
  welcomeContainer: { 
    flex: 1, 
    justifyContent: "center", 
    alignItems: "center", 
    paddingHorizontal: 40 
  },
  welcomeIconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "#E8F5E9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  welcomeText: { 
    fontSize: 28, 
    fontWeight: "700", 
    color: "#1B5E3C", 
    textAlign: "center",
    marginBottom: 12,
  },
  welcomeSubtext: { 
    fontSize: 16, 
    color: "#666", 
    textAlign: "center",
    lineHeight: 24,
  },
  
  chatContainer: { flex: 1 },
  chatContent: { padding: 16 },
  loader: { marginTop: 20 },
  messageBubble: { maxWidth: "85%", padding: 14, borderRadius: 16, marginVertical: 6, elevation: 1 },
  leftBubble: { alignSelf: "flex-start", backgroundColor: "#FFFFFF", borderBottomLeftRadius: 4 },
  rightBubble: { alignSelf: "flex-end", backgroundColor: "#E8F5E9", borderBottomRightRadius: 4 },
  messageText: { fontSize: 16, color: "#333", lineHeight: 22 },
  messageImage: { width: 180, height: 180, borderRadius: 12 },
  
  card: { 
    backgroundColor: "#FFFFFF", 
    width: "100%", 
    padding: 16, 
    borderRadius: 16, 
    shadowColor: "#000", 
    shadowOpacity: 0.08, 
    shadowRadius: 8, 
    elevation: 3,
    borderWidth: 1,
    borderColor: "#E8E8E8",
  },
  cardHeader: { 
    flexDirection: "row", 
    alignItems: "center", 
    marginBottom: 12,
    gap: 10,
  },
  cardTitle: { 
    fontSize: 18, 
    fontWeight: "700", 
    color: "#1B5E3C",
    flex: 1,
  },
  confidenceBadge: {
    backgroundColor: "#E8F5E9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: "flex-start",
    marginBottom: 12,
  },
  confidenceText: { 
    fontSize: 13, 
    fontWeight: "600", 
    color: "#1B5E3C" 
  },
  cardRow: { marginBottom: 12 },
  cardKey: { 
    fontWeight: "700", 
    color: "#1B5E3C", 
    fontSize: 15,
    marginBottom: 4,
  },
  cardValue: { 
    color: "#555", 
    fontSize: 14,
    lineHeight: 20,
  },
  cardListItem: { 
    color: "#555", 
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 8,
    marginTop: 2,
  },
  contactButton: { 
    marginTop: 16, 
    backgroundColor: "#1B5E3C", 
    padding: 14, 
    borderRadius: 12, 
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    elevation: 2,
  },
  contactButtonText: { 
    color: "#fff", 
    fontWeight: "700",
    fontSize: 16,
  },
  
  footerContainer: { 
    backgroundColor: "#FFFFFF", 
    borderTopWidth: 1, 
    borderTopColor: "#E8E8E8",
    paddingBottom: 10,
  },
  disclaimer: {
    fontSize: 12,
    color: "#999",
    textAlign: "center",
    paddingTop: 8,
    paddingBottom: 4,
  },
  footer: { 
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  previewBox: { 
    flexDirection: "row", 
    alignItems: "center", 
    backgroundColor: "#F0F0F0", 
    padding: 8,
    borderRadius: 12,
    marginBottom: 8,
    position: "relative",
  },
  previewImage: { 
    width: 60, 
    height: 60, 
    borderRadius: 8 
  },
  removeImageButton: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  inputContainer: { 
    flexDirection: "row", 
    alignItems: "center", 
    backgroundColor: "#F5F5F5", 
    borderRadius: 28, 
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  textInput: { 
    flex: 1, 
    fontSize: 16, 
    paddingHorizontal: 12,
    paddingVertical: 10,
    maxHeight: 100,
    color: "#333",
  },
  plusButton: { 
    padding: 6,
  },
  sendButton: { 
    backgroundColor: "#1B5E3C",
    borderRadius: 24,
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 4,
  },
  
  modalOverlay: { 
    flex: 1, 
    justifyContent: "flex-end", 
    backgroundColor: "rgba(0,0,0,0.5)" 
  },
  modalContent: { 
    backgroundColor: "white", 
    padding: 24, 
    borderTopLeftRadius: 24, 
    borderTopRightRadius: 24,
    maxHeight: "70%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: { 
    fontSize: 22, 
    fontWeight: "700", 
    color: "#1B5E3C" 
  },
  modalOption: { 
    flexDirection: "row", 
    alignItems: "center", 
    paddingVertical: 16,
    paddingHorizontal: 12,
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    marginBottom: 12,
  },
  modalIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#E8F5E9",
    justifyContent: "center",
    alignItems: "center",
  },
  modalTextContainer: {
    flex: 1,
    marginLeft: 16,
  },
  modalOptionTitle: { 
    fontSize: 17, 
    fontWeight: "600", 
    color: "#1B5E3C",
    marginBottom: 2,
  },
  modalOptionDesc: {
    fontSize: 13,
    color: "#666",
  },
  
  sidebarOverlay: { 
    flex: 1, 
    flexDirection: "row", 
    backgroundColor: "rgba(0,0,0,0.4)" 
  },
  sidebar: { 
    width: 320, 
    backgroundColor: "#fff", 
    padding: 20,
  },
  sidebarHeader: { 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "center",
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E8E8E8",
  },
  sidebarTitle: { 
    fontSize: 24, 
    fontWeight: "700",
    color: "#1B5E3C",
  },
  newChatButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F5E9",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 12,
    gap: 12,
  },
  newChatText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1B5E3C",
  },
  divider: {
    height: 1,
    backgroundColor: "#E8E8E8",
    marginVertical: 8,
  },
  historyItem: { 
    flexDirection: "row", 
    alignItems: "center", 
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 4,
    gap: 12,
  },
  historyItemText: { 
    fontSize: 15, 
    color: "#333",
    flex: 1,
  },
});