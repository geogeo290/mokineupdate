import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  SafeAreaView,
  FlatList,
  Dimensions,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

const { width } = Dimensions.get('window');
const isSmallDevice = width < 360;
const isTablet = width > 768;

export function Mescarnets() {
  const [searchText, setSearchText] = useState('');
  const navigation = useNavigation();

  const consultationsData = [
    { id: 1, date: 'Consultation du 03/09/2025' },
    { id: 2, date: 'Consultation du 03/09/2025' },
    { id: 3, date: 'Consultation du 03/09/2025' },
    { id: 4, date: 'Consultation du 03/09/2025' },
    { id: 5, date: 'Consultation du 03/09/2025' },
    { id: 6, date: 'Consultation du 03/09/2025' },
  ];

  const renderConsultationItem = ({ item }) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('carne')}
      style={styles.consultationItem}
    >
      <Text style={styles.consultationText}>{item.date}</Text>
      <Icon name="chevron-right" size={isSmallDevice ? 20 : 24} color="#666" />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={isSmallDevice ? 20 : 24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mes carnets</Text>
      </View>

      <View style={styles.content}>
        {/* Barre de recherche */}
        <View style={styles.searchContainer}>
          <Icon name="search" size={isSmallDevice ? 18 : 20} color="#ccc" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher"
            value={searchText}
            onChangeText={setSearchText}
            placeholderTextColor="#ccc"
          />
          <TouchableOpacity style={styles.filterButton}>
            <Icon name="tune" size={isSmallDevice ? 18 : 20} color="#666" />
          </TouchableOpacity>
        </View>

        {/* Liste des consultations */}
        <FlatList
          data={consultationsData}
          renderItem={renderConsultationItem}
          keyExtractor={(item) => item.id.toString()}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f5f5f5',
     paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: isTablet ? 30 : 16,
    paddingVertical: Platform.OS === 'ios' ? 18 : 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },

  backButton: {
    backgroundColor: '#2e7d32',
    borderRadius: isSmallDevice ? 18 : 20,
    width: isSmallDevice ? 35 : 40,
    height: isSmallDevice ? 35 : 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },

  headerTitle: {
    fontSize: isSmallDevice ? 18 : isTablet ? 24 : 20,
    fontWeight: '600',
    color: '#000',
    flex: 1,
  },

  content: {
    flex: 1,
    paddingHorizontal: isTablet ? 30 : 16,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: isSmallDevice ? 8 : 12,
    paddingVertical: isSmallDevice ? 6 : 8,
    marginTop: 16,
    marginBottom: 20,
  },

  searchIcon: { marginRight: 8 },

  searchInput: {
    flex: 1,
    fontSize: isSmallDevice ? 14 : 16,
    color: '#000',
    paddingVertical: 4,
  },

  filterButton: { padding: 4 },

  listContainer: { paddingBottom: 20 },

  consultationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: isSmallDevice ? 12 : 16,
    paddingHorizontal: 4,
    backgroundColor: '#fff',
  },

  consultationText: {
    fontSize: isSmallDevice ? 14 : 16,
    color: '#333',
    flex: 1,
  },

  separator: {
    height: 1,
    backgroundColor: '#e0e0e0',
    marginHorizontal: 4,
  },
});
