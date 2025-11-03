
import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity, Switch, ScrollView, Modal, Platform, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as Notifications from 'expo-notifications';

const AddTask = ({ onClose, onAddTask }) => {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [tag, setTag] = useState('Work');
  const [customTag, setCustomTag] = useState('');
  const [isTagPickerVisible, setIsTagPickerVisible] = useState(false);
  const [createChecklist, setCreateChecklist] = useState(false);
  const [checklistItems, setChecklistItems] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State for Date and Time Pickers
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const tags = ['Work', 'School', 'Gym', 'Custom'];

  useEffect(() => {
    registerForPushNotificationsAsync();

    const notificationListener = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification Received:', notification);
    });

    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Notification Response:', response);
    });

    Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });

    return () => {
      Notifications.removeNotificationSubscription(notificationListener);
      Notifications.removeNotificationSubscription(responseListener);
    };
  }, []);

  async function registerForPushNotificationsAsync() {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      alert('Failed to get push token for push notification!');
      return;
    }

    try {
        const token = (await Notifications.getExpoPushTokenAsync({
            projectId: process.env.EXPO_PUBLIC_PROJECT_ID,
        })).data;
        console.log('Expo push token:', token);
    } catch (e) {
        console.error("Failed to get push token", e);
    }
  }

  async function schedulePushNotification(date, title) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Task Reminder: " + title,
        body: 'Your task is due soon!',
      },
      trigger: { date },
    });
  }

  // Handlers for Date and Time Pickers
  const onDateChange = (event, selectedDate) => {
    const currentDate = selectedDate || date;
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    setDate(currentDate);
  };

  const onTimeChange = (event, selectedTime) => {
    const currentTime = selectedTime || time;
    if (Platform.OS === 'android') {
      setShowTimePicker(false);
    }
    setTime(currentTime);
  };
  
  const handlePickerConfirm = () => {
    setShowDatePicker(false);
    setShowTimePicker(false);
  };

  const handleAddTask = async () => {
    if (title.trim() === '' || isSubmitting) {
      return;
    }

    setIsSubmitting(true);

    const finalTag = tag === 'Custom' ? customTag : tag;
    const newTask = {
      id: Date.now().toString(),
      title,
      notes,
      time: time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: date.toISOString().split('T')[0], // Save date in YYYY-MM-DD format
      tag: finalTag,
      checklist: checklistItems,
      completed: false,
    };

    try {
        await onAddTask(newTask);
        // Schedule notification
        const notificationDate = new Date(`${newTask.date}T${time.toTimeString().split(' ')[0]}`);
        schedulePushNotification(notificationDate, title);
    } catch (error) {
        console.error("Error in onAddTask:", error);
        setIsSubmitting(false); // Allow user to try again if task creation fails
    }
  };

  const addChecklistItem = () => {
    setChecklistItems([...checklistItems, { id: Date.now().toString(), text: '', completed: false }]);
  };

  const updateChecklistItem = (id, text) => {
    setChecklistItems(checklistItems.map(item => (item.id === id ? { ...item, text } : item)));
  };

  const selectTag = (selectedTag) => {
    setTag(selectedTag);
    setIsTagPickerVisible(false);
    if (selectedTag !== 'Custom') {
        setCustomTag('');
    }
  };
  
  // Helper to format date for display
  const getDisplayDate = () => {
      return date.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
  }

  const renderIosPickerModal = () => (
    <Modal
        transparent={true}
        animationType="slide"
        visible={(showDatePicker || showTimePicker) && Platform.OS === 'ios'}
        onRequestClose={handlePickerConfirm}
    >
        <TouchableOpacity style={styles.iosPickerBackdrop} onPress={handlePickerConfirm}>
            <View style={styles.iosPickerContainer}>
                <View style={styles.iosPickerHeader}>
                    <TouchableOpacity onPress={handlePickerConfirm}>
                        <Text style={styles.iosPickerButton}>Done</Text>
                    </TouchableOpacity>
                </View>
                {showDatePicker && (
                    <DateTimePicker
                        value={date}
                        mode="date"
                        display="inline"
                        onChange={onDateChange}
                        style={styles.iosDatePicker}
                    />
                )}
                {showTimePicker && (
                    <DateTimePicker
                        value={time}
                        mode="time"
                        display="spinner"
                        onChange={onTimeChange}
                    />
                )}
            </View>
        </TouchableOpacity>
    </Modal>
  );


  return (
    <View style={styles.modalContainer}>
      {/* Tag Picker Modal */}
      <Modal
        transparent={true}
        visible={isTagPickerVisible}
        animationType="fade"
        onRequestClose={() => setIsTagPickerVisible(false)}
      >
        <TouchableOpacity style={styles.pickerBackdrop} onPress={() => setIsTagPickerVisible(false)}>
          <View style={styles.pickerContainer}>
            {tags.map(t => (
              <TouchableOpacity key={t} style={styles.pickerOption} onPress={() => selectTag(t)}>
                <Text style={styles.pickerOptionText}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {renderIosPickerModal()}

      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={28} color="black" />
          </TouchableOpacity>
          <TextInput
            style={styles.headerTitleInput}
            placeholder="Task Title"
            value={title}
            onChangeText={setTitle}
          />
          <TouchableOpacity style={styles.addButton} onPress={handleAddTask} disabled={isSubmitting}>
            {isSubmitting ? 
                <ActivityIndicator size="small" color="#FFFFFF" /> : 
                <Text style={styles.addButtonText}>Add</Text>
            }
          </TouchableOpacity>
        </View>
        <ScrollView style={styles.content}>
          <TextInput
            style={styles.notesInput}
            placeholder="Write notes here"
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          {/* Time Picker */}
          <TouchableOpacity style={styles.optionRow} onPress={() => setShowTimePicker(true)}>
            <Ionicons name="time-outline" size={24} color="#555" />
            <Text style={styles.optionText}>{time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
          </TouchableOpacity>

          {/* Date Picker */}
          <TouchableOpacity style={styles.optionRow} onPress={() => setShowDatePicker(true)}>
            <Ionicons name="calendar-outline" size={24} color="#555" />
            <Text style={styles.optionText}>{getDisplayDate()}</Text>
          </TouchableOpacity>

          {showDatePicker && Platform.OS === 'android' && (
            <DateTimePicker
                value={date}
                mode="date"
                display="default"
                onChange={onDateChange}
            />
          )}

          {showTimePicker && Platform.OS === 'android' && (
            <DateTimePicker
                value={time}
                mode="time"
                display="spinner"
                onChange={onTimeChange}
                accentColor="#8A2BE2"
            />
          )}

          {/* Tag Picker */}
          <View style={styles.optionRow}>
            <Ionicons name="pricetag-outline" size={24} color="#555" />
            <TouchableOpacity style={styles.pickerButton} onPress={() => setIsTagPickerVisible(true)}>
              <Text style={styles.optionText}>{tag === 'Custom' && customTag ? customTag : tag}</Text>
            </TouchableOpacity>
          </View>

          {tag === 'Custom' && (
            <View style={styles.optionRow}>
                <View style={{width: 24, marginLeft: 5}} />
                <TextInput
                    style={styles.optionInput}
                    placeholder="Enter custom tag name"
                    value={customTag}
                    onChangeText={setCustomTag}
                />
            </View>
          )}

          {/* Checklist */}
          <View style={styles.checklistContainer}>
            <View style={styles.checklistHeader}>
              <Text style={styles.checklistTitle}>Create checklist</Text>
              <Switch
                value={createChecklist}
                onValueChange={setCreateChecklist}
                trackColor={{ false: '#767577', true: '#8A2BE2' }}
                thumbColor="#f4f3f4"
              />
            </View>
            {createChecklist && (
              <View>
                {checklistItems.map((item, index) => (
                  <TextInput
                    key={item.id}
                    style={styles.checklistItemInput}
                    placeholder={`Sub-task ${index + 1}`}
                    value={item.text}
                    onChangeText={(text) => updateChecklistItem(item.id, text)}
                  />
                ))}
                <TouchableOpacity style={styles.addTaskButton} onPress={addChecklistItem}>
                  <Ionicons name="add" size={24} color="black" />
                  <Text>Add sub-task</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  container: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
    height: '95%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
  },
  headerTitleInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginLeft: 10,
    marginRight: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  addButton: {
    backgroundColor: 'black',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    minWidth: 60, // Ensure button has a consistent width
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  notesInput: {
    fontSize: 16,
    paddingVertical: 10,
    minHeight: 80,
    textAlignVertical: 'top',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  optionInput: {
      flex: 1,
      fontSize: 16,
      marginLeft: 15
  },
  optionText: {
    fontSize: 16,
    marginLeft: 15,
  },
  pickerButton: {
      flex: 1,
  },
  checklistContainer: {
    marginTop: 20,
  },
  checklistHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  checklistTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  addTaskButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    padding: 5,
  },
  checklistItemInput: {
    fontSize: 16,
    paddingVertical: 8,
    marginLeft: 30,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE'
  },
  // Tag Picker Modal Styles
  pickerBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  pickerContainer: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 10,
    width: '80%',
    maxHeight: '60%',
  },
  pickerOption: {
    paddingVertical: 15,
    alignItems: 'center',
  },
  pickerOptionText: {
    fontSize: 18,
    color: '#333',
  },
  // iOS Picker Styles
  iosPickerBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.4)'
  },
  iosPickerContainer: {
    backgroundColor: '#fff',
    borderTopRightRadius: 20,
    borderTopLeftRadius: 20,
    paddingBottom: 20,
  },
  iosPickerHeader: {
    alignItems: 'flex-end',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE'
  },
  iosPickerButton: {
    fontSize: 18,
    color: '#8A2BE2', // Theme color
    fontWeight: '600'
  },
  iosDatePicker: {
      height: 350,
  },
});

export default AddTask;
