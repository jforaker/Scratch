import React, { memo } from 'react';
import { type GestureResponderEvent, Text } from 'react-native';
import { createStyleSheet, useStyles } from 'react-native-unistyles';
import AppButton from '../../../components/AppButton';
import { FileMinusCorner } from 'lucide-react-native';

interface NoteListItemProps {
  noteId: string;
  title: string;
  isSelected: boolean;
  backgroundColor: string;
  textColor: string;
  onSelect: (noteId: string) => void;
  onPressIn: (noteId: string, event: GestureResponderEvent) => void;
}

function NoteListItem({
  noteId,
  title,
  isSelected,
  backgroundColor,
  textColor,
  onSelect,
  onPressIn,
}: NoteListItemProps) {
  const { styles } = useStyles(stylesheet);

  return (
    <AppButton
      variant="unstyled"
      onPress={() => onSelect(noteId)}
      onPressIn={(event: GestureResponderEvent) => onPressIn(noteId, event)}
      style={[
        styles.noteItem,
        isSelected && styles.noteItemSelected,
        { backgroundColor },
      ]}
      pressedOpacity={0.9}
    >
      <FileMinusCorner size={14} color={textColor} />
      <Text
        numberOfLines={1}
        style={[
          styles.noteItemText,
          isSelected && styles.noteItemTextSelected,
          { color: textColor },
        ]}
      >
        {title}
      </Text>
    </AppButton>
  );
}

const stylesheet = createStyleSheet((theme) => ({
  noteItem: {
    paddingVertical: theme.spacing.noteItemVertical,
    paddingHorizontal: theme.spacing.noteItemHorizontal,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: theme.radius.md,
    marginBottom: 4,
    borderWidth: theme.layout.hairlineWidth,
    borderColor: 'transparent',
  },
  noteItemSelected: {
    backgroundColor: theme.colors.sidebarSelected,
    borderColor: theme.colors.headerBorder,
  },
  noteItemText: {
    color: theme.colors.text,
    fontSize: theme.typography.listFontSize,
    fontFamily: theme.typography.fontFamily,
    flexShrink: 1,
    opacity: 0.9,
  },
  noteItemTextSelected: {
    fontWeight: '700',
    opacity: 1,
  },
}));

function arePropsEqual(prev: NoteListItemProps, next: NoteListItemProps) {
  return (
    prev.noteId === next.noteId &&
    prev.title === next.title &&
    prev.isSelected === next.isSelected &&
    prev.backgroundColor === next.backgroundColor &&
    prev.textColor === next.textColor
  );
}

export default memo(NoteListItem, arePropsEqual);
