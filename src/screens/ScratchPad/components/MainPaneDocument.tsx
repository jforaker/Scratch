import React, { useEffect, useRef } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import type { ViewProps } from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import type { MainPaneCopy } from '../routes';

type MainPaneKeyEvent = {
  nativeEvent: {
    key?: string;
  };
};

type MacOSKeyViewProps = ViewProps & {
  keyDownEvents?: { key: string }[];
  onKeyDown?: (event: MainPaneKeyEvent) => void;
  enableFocusRing?: boolean;
};

// Shell shared by every main pane that is a document rather than the editor:
// Settings, Shelf, Archive, Forgotten, Trash.
export function MainPaneDocument({
  copy,
  onReturnToScratch,
  children,
}: {
  copy: MainPaneCopy;
  onReturnToScratch: () => void;
  children: React.ReactNode;
}) {
  const { styles } = useStyles(stylesheet);
  const keyViewRef = useRef<View>(null);

  useEffect(() => {
    if (Platform.OS === 'macos') {
      keyViewRef.current?.focus();
    }
  }, []);

  const macOSKeyProps: MacOSKeyViewProps =
    Platform.OS === 'macos'
      ? {
          focusable: true,
          // Focusable only to catch Escape; the AppKit focus ring is noise here.
          enableFocusRing: false,
          keyDownEvents: [{ key: 'Escape' }],
          onKeyDown: (event) => {
            if (event.nativeEvent.key === 'Escape') {
              onReturnToScratch();
            }
          },
        }
      : {};

  return (
    <View style={styles.mainPane} ref={keyViewRef} {...macOSKeyProps}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.document}>
          <Text style={styles.title}>{copy.title}</Text>
          <Text style={styles.subtitle}>{copy.subtitle}</Text>
          {children}
        </View>
      </ScrollView>

      <View style={styles.statusBar}>
        <Text style={styles.statusText}>{copy.title}</Text>
        <Text style={styles.statusText}>Press Esc to return</Text>
      </View>
    </View>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  mainPane: {
    flex: 1,
    backgroundColor: theme.colors.editorBackground,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: theme.spacing.editorX,
    paddingTop: 44,
    paddingBottom: 60,
  },
  document: {
    width: '100%',
    maxWidth: 744,
    alignSelf: 'flex-start',
  },
  title: {
    color: theme.colors.textPrimary,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
  },
  subtitle: {
    color: theme.colors.textTertiary,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 2,
  },
  statusBar: {
    height: theme.layout.statusBarHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: theme.layout.hairlineWidth,
    borderTopColor: theme.colors.separator,
    backgroundColor: theme.colors.statusBackground,
    paddingHorizontal: theme.spacing.editorX,
  },
  statusText: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.statusFontSize,
    fontWeight: '500',
  },
}));
