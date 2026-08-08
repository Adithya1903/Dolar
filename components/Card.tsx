import React from 'react';
import { View, Text, Platform } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { Colors } from '@/constants/Colors';
import { Card as CardType } from '@/lib/api/types';

interface Props {
  card: CardType;
  holderName: string;
  height?: number;
}

const numFamily = Platform.OS === 'ios' ? undefined : 'Inter_600SemiBold';

export function VirtualCard({ card, holderName, height = 220 }: Props) {
  const frozen = card.status === 'frozen';
  return (
    <View
      style={{
        height,
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOpacity: 0.12,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
      }}
    >
      <Svg width="100%" height="100%" style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={Colors.gradient1} />
            <Stop offset="1" stopColor={Colors.gradient2} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#g)" />
      </Svg>

      <View style={{ flex: 1, padding: 24, justifyContent: 'space-between' }}>
        <View
          style={{ flexDirection: 'row', justifyContent: 'space-between' }}
        >
          <Text
            style={{
              color: 'rgba(255,255,255,0.78)',
              fontSize: 13,
              fontWeight: '500',
              letterSpacing: 0.4,
              fontFamily: 'Inter_500Medium',
            }}
          >
            {frozen ? 'Frozen' : 'Virtual card'}
          </Text>
          <Text
            style={{
              color: '#fff',
              fontSize: 18,
              fontWeight: '700',
              fontFamily: 'Inter_700Bold',
              letterSpacing: -0.5,
            }}
          >
            Dolar
          </Text>
        </View>

        <View>
          <Text
            style={{
              color: '#fff',
              fontSize: 22,
              fontFamily: numFamily,
              fontVariant: ['tabular-nums'],
              letterSpacing: 4,
              fontWeight: '600',
            }}
          >
            ••••  ••••  ••••  {card.last4}
          </Text>

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginTop: 16,
            }}
          >
            <View>
              <Text style={labelStyle}>CARDHOLDER</Text>
              <Text style={valueStyle} numberOfLines={1}>
                {holderName.toUpperCase()}
              </Text>
            </View>
            <View>
              <Text style={labelStyle}>EXPIRES</Text>
              <Text style={valueStyle}>
                {String(card.expMonth).padStart(2, '0')}/{card.expYear}
              </Text>
            </View>
            <View>
              <Text style={labelStyle}>VISA</Text>
              <Text style={[valueStyle, { fontStyle: 'italic' }]}>VISA</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const labelStyle = {
  color: 'rgba(255,255,255,0.6)',
  fontSize: 10,
  fontWeight: '500' as const,
  letterSpacing: 1,
  fontFamily: 'Inter_500Medium',
};

const valueStyle = {
  color: '#fff',
  fontSize: 13,
  fontWeight: '600' as const,
  fontFamily: 'Inter_600SemiBold',
  marginTop: 2,
};
