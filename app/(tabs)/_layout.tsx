import { useState } from 'react';
import { Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import DonateModal from '@/components/DonateModal';
import { colors } from '@/theme';

export default function TabsLayout() {
  const [donateOpen, setDonateOpen] = useState(false);

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.text,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarStyle: {
            backgroundColor: colors.background,
            borderTopColor: colors.border,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Trang chủ',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="home" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="shorts"
          options={{
            title: 'Shorts',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="play-circle-outline" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="donate"
          options={{
            title: 'Ủng hộ',
            tabBarIcon: ({ size }) => (
              <Image
                source={require('../../assets/images/an-xin.png')}
                style={{ width: size + 4, height: size + 4 }}
                resizeMode="contain"
              />
            ),
          }}
          listeners={{
            tabPress: (e) => {
              e.preventDefault(); // không chuyển màn, chỉ mở popup
              setDonateOpen(true);
            },
          }}
        />
        <Tabs.Screen
          name="search"
          options={{
            title: 'Tìm kiếm',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="search" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="library"
          options={{
            title: 'Thư viện',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="library" size={size} color={color} />
            ),
          }}
        />
      </Tabs>

      <DonateModal visible={donateOpen} onClose={() => setDonateOpen(false)} />
    </>
  );
}
