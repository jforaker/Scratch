import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { Hoverable } from './Hoverable';
import InputSpinner from 'react-native-input-spinner';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import {
  EDITOR_FONT_CHOICES,
  EDITOR_FONT_SIZES,
  getEditorFontPreviewStyle,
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
import type { MainPaneCopy } from '../routes';
import { MainPaneDocument } from './MainPaneDocument';

const FONT_PREVIEW_PARAGRAPH =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.';

export function SettingsPane({
  copy,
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
  copy: MainPaneCopy;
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

  const handleEditorFontSizeChange = (value: unknown) => {
    const nextSize = Number(value);

    if (isEditorFontSize(nextSize)) {
      onChangeEditorFontSize(nextSize);
    }
  };

  return (
    <MainPaneDocument copy={copy} onReturnToScratch={onReturnToScratch}>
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
                <Hoverable
                  key={option.persona}
                  activeOpacity={0.72}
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
                  hoveredStyle={!isActive && styles.personaButtonHovered}
                >
                  <View
                    style={[
                      styles.personaSwatch,
                      { backgroundColor: option.swatchColor },
                    ]}
                  />
                </Hoverable>
              );
            })}
          </View>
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

        <SettingsRow
          label="Editor font"
          isLast
          footer={
            <Text
              style={[
                styles.fontPreviewText,
                getEditorFontPreviewStyle(editorFont, editorFontSize),
              ]}
            >
              {FONT_PREVIEW_PARAGRAPH}
            </Text>
          }
        >
          <SettingsSegmentedControl
            value={editorFont}
            options={EDITOR_FONT_CHOICES.map((choice) => ({
              value: choice,
              label: choice,
            }))}
            onChange={onChangeEditorFont}
          />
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
          <Hoverable
            activeOpacity={0.74}
            onPress={() => {
              revealNotesInFinder();
            }}
            style={styles.menuLikeValue}
            hoveredStyle={styles.menuLikeValueHovered}
          >
            <Ionicons
              name="folder-open-outline"
              size={13}
              color={theme.colors.textSecondary}
            />
            <Text style={styles.menuLikeText}>Reveal in Finder</Text>
          </Hoverable>
        </SettingsRow>
      </SettingsSection>
    </MainPaneDocument>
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
  footer,
  isLast = false,
}: {
  label: string;
  detail?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  isLast?: boolean;
}) {
  const { styles } = useStyles(stylesheet);

  return (
    <View style={[styles.row, isLast && styles.rowLast]}>
      <View style={styles.rowLine}>
        <View style={styles.rowText}>
          <Text style={styles.rowLabel}>{label}</Text>
          {detail ? <Text style={styles.rowDetail}>{detail}</Text> : null}
        </View>
        <View style={styles.rowControl}>{children}</View>
      </View>
      {footer ? <View style={styles.rowFooter}>{footer}</View> : null}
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
          <Hoverable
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
            hoveredStyle={!isActive && styles.segmentedOptionHovered}
          >
            <Text
              style={[
                styles.segmentedOptionText,
                isActive && styles.segmentedOptionTextActive,
              ]}
            >
              {option.label}
            </Text>
          </Hoverable>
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
    borderBottomWidth: theme.layout.hairlineWidth,
    borderBottomColor: theme.colors.separator,
  },
  rowLine: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowFooter: {
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.lg,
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
  segmentedOptionHovered: {
    backgroundColor: theme.colors.controlBackgroundActive,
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
  personaButtonHovered: {
    borderColor: theme.colors.controlBorder,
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
  menuLikeValueHovered: {
    backgroundColor: theme.colors.controlBackgroundActive,
  },
  menuLikeText: {
    color: theme.colors.textPrimary,
    fontSize: theme.typography.toolbarFontSize,
    fontWeight: '600',
  },
}));
