import React, { useLayoutEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';
import type { SaveStatusLabel } from '../saveStatus';

export const saveStatusFadeMs = 180;

export const SaveStatusText = React.memo(function SaveStatusText({
  label,
  style,
}: {
  label: SaveStatusLabel;
  style?: StyleProp<TextStyle>;
}) {
  const [incoming, setIncoming] = useState(label);
  const [outgoing, setOutgoing] = useState<SaveStatusLabel | null>(null);
  const incomingOpacity = useRef(new Animated.Value(1)).current;
  const outgoingOpacity = useRef(new Animated.Value(0)).current;

  if (label !== incoming) {
    incomingOpacity.setValue(0);
    outgoingOpacity.setValue(1);
    setIncoming(label);
    setOutgoing(incoming);
  }

  useLayoutEffect(() => {
    if (outgoing == null) return undefined;

    let cancelled = false;
    const animation = Animated.parallel([
      Animated.timing(outgoingOpacity, {
        toValue: 0,
        duration: saveStatusFadeMs,
        useNativeDriver: true,
      }),
      Animated.timing(incomingOpacity, {
        toValue: 1,
        duration: saveStatusFadeMs,
        useNativeDriver: true,
      }),
    ]);

    animation.start(({ finished }) => {
      if (!finished || cancelled) return;
      setOutgoing(null);
    });

    return () => {
      cancelled = true;
      animation.stop();
    };
  }, [incomingOpacity, outgoing, outgoingOpacity]);

  const sizer =
    outgoing != null && outgoing.length > incoming.length ? outgoing : incoming;

  return (
    <View style={styles.slot}>
      <Text
        style={[style, styles.sizer]}
        numberOfLines={1}
        accessible={false}
        importantForAccessibility="no"
      >
        {sizer}
      </Text>
      <Animated.Text
        style={[style, styles.layer, { opacity: incomingOpacity }]}
        numberOfLines={1}
      >
        {incoming}
      </Animated.Text>
      {outgoing != null ? (
        <Animated.Text
          style={[style, styles.layer, { opacity: outgoingOpacity }]}
          numberOfLines={1}
          accessible={false}
          importantForAccessibility="no"
        >
          {outgoing}
        </Animated.Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  slot: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  sizer: {
    opacity: 0,
  },
  layer: {
    position: 'absolute',
    right: 0,
    top: 0,
  },
});
