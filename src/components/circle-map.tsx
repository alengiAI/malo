import { Platform, View } from 'react-native';
import MapView, { Circle } from 'react-native-maps';

import type { Point } from '@/data/types';
import { useTheme } from '@/theme/theme';

type Props = { point: Point; height: number; radius: number; zoom: number };

/** A still map with a circle on it, to show roughly where something is. */
export function CircleMap({ point, height, radius, zoom }: Props) {
  const { colors, scheme } = useTheme();
  return (
    <View style={{ height }} className="overflow-hidden rounded-lg bg-surface" pointerEvents="none">
      <MapView
        // The map only reads where to start once, so another place needs another map.
        key={`${point.latitude},${point.longitude}`}
        userInterfaceStyle={scheme}
        style={{ flex: 1 }}
        mapType={Platform.OS === 'ios' ? 'mutedStandard' : 'standard'}
        liteMode={Platform.OS === 'android'}
        initialRegion={{ ...point, latitudeDelta: zoom, longitudeDelta: zoom }}
      >
        <Circle
          center={point}
          radius={radius}
          strokeWidth={2}
          strokeColor={colors.tint}
          fillColor="rgba(35,71,217,0.16)"
        />
      </MapView>
    </View>
  );
}
