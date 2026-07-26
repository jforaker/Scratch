import React, { useEffect, useRef } from 'react';
import {
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import type { ViewProps } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import InputSpinner from 'react-native-input-spinner';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import {
  EDITOR_FONT_PREVIEW_FAMILIES,
  EDITOR_FONT_SIZES,
  getEditorLineHeight,
  isEditorFontSize,
  type EditorFontChoice,
  type EditorFontSize,
} from '../../../constants/appearance';
import {
  THEME_PERSONA_OPTIONS,
  THEME_SCHEME_OPTIONS,
  type ThemePersona,
  type ThemeScheme,
} from '../../../constants/theme';
import { revealNotesInFinder } from '../../../services/noteFiles';
import { EditorFontSegmentedControl } from './EditorFontSegmentedControl';

type SettingsKeyEvent = {
  nativeEvent: {
    key?: string;
  };
};

type MacOSKeyViewProps = ViewProps & {
  keyDownEvents?: { key: string }[];
  onKeyDown?: (event: SettingsKeyEvent) => void;
};

export function SettingsPane({
  themeScheme,
  themePersona,
  editorFont,
  editorFontSize,
  onChangeThemeScheme,
  onChangeThemePersona,
  onChangeEditorFont,
  onChangeEditorFontSize,
  onReturnToScratch,
}: {
  themeScheme: ThemeScheme;
  themePersona: ThemePersona;
  editorFont: EditorFontChoice;
  editorFontSize: EditorFontSize;
  onChangeThemeScheme: (value: ThemeScheme) => void;
  onChangeThemePersona: (value: ThemePersona) => void;
  onChangeEditorFont: (value: EditorFontChoice) => void;
  onChangeEditorFontSize: (value: EditorFontSize) => void;
  onReturnToScratch: () => void;
}) {
  const { styles, theme } = useStyles(stylesheet);
  const fontPreviewFamily = EDITOR_FONT_PREVIEW_FAMILIES[editorFont];
  const fontPreviewLineHeight = getEditorLineHeight(editorFontSize);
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
          keyDownEvents: [{ key: 'Escape' }],
          onKeyDown: (event) => {
            if (event.nativeEvent.key === 'Escape') {
              onReturnToScratch();
            }
          },
        }
      : {};

  const handleEditorFontSizeChange = (value: unknown) => {
    const nextSize = Number(value);

    if (isEditorFontSize(nextSize)) {
      onChangeEditorFontSize(nextSize);
    }
  };

  return (
    <View style={styles.mainPane} ref={keyViewRef} {...macOSKeyProps}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.document}>
          <Text style={styles.title}>Settings</Text>
          <Text style={styles.subtitle}>
            Changes apply immediately. There is no Save button.
          </Text>

          <SettingsSection title="Appearance">
            <SettingsRow label="Theme">
              <SettingsSegmentedControl
                value={themeScheme}
                options={THEME_SCHEME_OPTIONS.map((option) => ({
                  value: option.scheme,
                  label: option.label,
                }))}
                onChange={onChangeThemeScheme}
              />
            </SettingsRow>

            <SettingsRow label="Persona">
              <View style={styles.personaSwatches}>
                {THEME_PERSONA_OPTIONS.map((option) => {
                  const isActive = themePersona === option.persona;

                  return (
                    <TouchableOpacity
                      key={option.persona}
                      activeOpacity={0.72}
                      accessibilityRole="button"
                      accessibilityLabel={`${option.label} persona`}
                      accessibilityState={{ selected: isActive }}
                      onPress={() => {
                        if (!isActive) {
                          onChangeThemePersona(option.persona);
                        }
                      }}
                      style={[
                        styles.personaButton,
                        isActive && styles.personaButtonActive,
                      ]}
                    >
                      <View
                        style={[
                          styles.personaSwatch,
                          { backgroundColor: option.swatchColor },
                        ]}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>
            </SettingsRow>

            <SettingsRow label="Editor font">
              <EditorFontSegmentedControl
                value={editorFont}
                onChange={onChangeEditorFont}
              />
            </SettingsRow>

            <SettingsRow label="Editor text size">
              <InputSpinner
                min={EDITOR_FONT_SIZES[0]}
                max={EDITOR_FONT_SIZES[EDITOR_FONT_SIZES.length - 1]}
                step={1}
                value={editorFontSize}
                onChange={handleEditorFontSizeChange}
                editable={false}
                rounded={false}
                showBorder={false}
                shadow={false}
                width={128}
                height={32}
                color={theme.colors.controlBackground}
                colorLeft={theme.colors.controlBackground}
                colorRight={theme.colors.controlBackground}
                colorPress={theme.colors.controlBackgroundActive}
                background={theme.colors.controlBackground}
                textColor={theme.colors.textPrimary}
                buttonTextColor={theme.colors.textSecondary}
                fontSize={theme.typography.toolbarFontSize}
                buttonFontSize={17}
                style={styles.spinner}
                inputStyle={styles.spinnerInput}
                buttonStyle={styles.spinnerButton}
              />
            </SettingsRow>

            <SettingsRow label="Font preview" isLast>
              <Text
                style={[
                  styles.fontPreviewText,
                  {
                    fontFamily: fontPreviewFamily,
                    fontSize: editorFontSize,
                    lineHeight: fontPreviewLineHeight,
                  },
                ]}
              >
                Lorem ipsum dolor sit amet, consectetur adipiscing elit.
              </Text>
            </SettingsRow>
          </SettingsSection>

          <SettingsSection title="Organization">
            <SettingsRow
              label="Mark as Forgotten after"
              detail="Untouched scratches move out of your way"
            >
              <MenuLikeValue label="60 days" />
            </SettingsRow>

            <SettingsRow label="Empty Trash after">
              <MenuLikeValue label="30 days" />
            </SettingsRow>

            <SettingsRow
              label="Notes on disk"
              detail="Your notes are plain markdown files"
              isLast
            >
              <TouchableOpacity
                activeOpacity={0.74}
                accessibilityRole="button"
                onPress={() => {
                  revealNotesInFinder();
                }}
                style={styles.menuLikeValue}
              >
                <Ionicons
                  name="folder-open-outline"
                  size={13}
                  color={theme.colors.textSecondary}
                />
                <Text style={styles.menuLikeText}>Reveal in Finder</Text>
              </TouchableOpacity>
            </SettingsRow>
          </SettingsSection>
        </View>
      </ScrollView>

      <View style={styles.statusBar}>
        <Text style={styles.statusText}>Scratch</Text>
        <Text style={styles.statusText}>Press Esc to return</Text>
      </View>
    </View>
  );
}

function SettingsSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { styles } = useStyles(stylesheet);

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View>{children}</View>
    </View>
  );
}

function SettingsRow({
  label,
  detail,
  children,
  isLast = false,
}: {
  label: string;
  detail?: string;
  children: React.ReactNode;
  isLast?: boolean;
}) {
  const { styles } = useStyles(stylesheet);

  return (
    <View style={[styles.row, isLast && styles.rowLast]}>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        {detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}
      </View>
      <View style={styles.rowControl}>{children}</View>
    </View>
  );
}

function SettingsSegmentedControl<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const { styles } = useStyles(stylesheet);

  return (
    <View style={styles.segmentedControl}>
      {options.map((option) => {
        const isActive = option.value === value;

        return (
          <TouchableOpacity
            key={option.value}
            onPress={() => {
              if (!isActive) {
                onChange(option.value);
              }
            }}
            activeOpacity={0.74}
            style={[
              styles.segmentedOption,
              isActive && styles.segmentedOptionActive,
            ]}
          >
            <Text
              style={[
                styles.segmentedOptionText,
                isActive && styles.segmentedOptionTextActive,
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function MenuLikeValue({ label }: { label: string }) {
  const { styles, theme } = useStyles(stylesheet);

  return (
    <View
      accessibilityRole="button"
      accessibilityState={{ disabled: true }}
      style={styles.menuLikeValue}
    >
      <Text style={styles.menuLikeText}>{label}</Text>
      <Ionicons
        name="chevron-down"
        size={12}
        color={theme.colors.textSecondary}
      />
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
    alignSelf: 'center',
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
  section: {
    marginTop: 34,
  },
  sectionTitle: {
    color: theme.colors.textTertiary,
    fontSize: theme.typography.sectionFontSize,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0,
    marginBottom: theme.spacing.md,
  },
  row: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: theme.layout.hairlineWidth,
    borderBottomColor: theme.colors.separator,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowText: {
    flex: 1,
    minWidth: 0,
    paddingRight: theme.spacing.xl,
  },
  rowLabel: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  rowDetail: {
    color: theme.colors.textTertiary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 1,
  },
  rowControl: {
    minWidth: 168,
    alignItems: 'flex-end',
  },
  fontPreviewText: {
    maxWidth: 360,
    color: theme.colors.textPrimary,
    textAlign: 'left',
  },
  segmentedControl: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.controlBackground,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
  },
  segmentedOption: {
    minWidth: 64,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.sm,
  },
  segmentedOptionActive: {
    backgroundColor: theme.colors.controlBackgroundActive,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
  },
  segmentedOptionText: {
    color: theme.colors.textSecondary,
    fontSize: theme.typography.toolbarFontSize,
    fontWeight: '500',
  },
  segmentedOptionTextActive: {
    color: theme.colors.textPrimary,
    fontWeight: '700',
  },
  personaSwatches: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  personaButton: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  personaButtonActive: {
    borderColor: theme.colors.accent,
  },
  personaSwatch: {
    width: 18,
    height: 18,
    borderRadius: theme.radius.pill,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
  },
  spinner: {
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    backgroundColor: theme.colors.controlBackground,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
  },
  spinnerInput: {
    fontWeight: '700',
    color: theme.colors.textPrimary,
    backgroundColor: theme.colors.controlBackground,
  },
  spinnerButton: {
    width: 34,
    backgroundColor: theme.colors.controlBackground,
  },
  menuLikeValue: {
    minWidth: 92,
    height: 28,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: theme.colors.controlBackground,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: theme.colors.controlBorder,
  },
  menuLikeText: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.toolbarFontSize,
    fontWeight: '600',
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
