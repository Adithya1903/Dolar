import React from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Path } from 'react-native-svg';
import { Colors } from '@/constants/Colors';
import { projectMonthly } from '@/lib/utils/yieldCalculator';

interface Props {
  principal: number;
  apy: number;
  height?: number;
}

export function YieldChart({ principal, apy, height = 160 }: Props) {
  const data = projectMonthly(principal, apy, 12);
  const min = data[0].balance;
  const max = data[data.length - 1].balance;
  const W = 320;
  const H = height;
  const pad = 8;

  const xy = data.map((d, i) => {
    const x = pad + (i / (data.length - 1)) * (W - pad * 2);
    const y =
      H - pad - ((d.balance - min) / (max - min || 1)) * (H - pad * 2);
    return { x, y };
  });

  const linePath = xy
    .map((p, i) => (i === 0 ? `M${p.x},${p.y}` : `L${p.x},${p.y}`))
    .join(' ');
  const fillPath = `${linePath} L${xy[xy.length - 1].x},${H - pad} L${pad},${
    H - pad
  } Z`;

  return (
    <View style={{ height: H, width: '100%' }}>
      <Svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
        <Defs>
          <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={Colors.accent} stopOpacity="0.25" />
            <Stop offset="1" stopColor={Colors.accent} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Path d={fillPath} fill="url(#fill)" />
        <Path d={linePath} stroke={Colors.accent} strokeWidth={2.5} fill="none" />
      </Svg>
    </View>
  );
}
