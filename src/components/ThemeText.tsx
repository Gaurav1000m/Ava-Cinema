import React from 'react';
import { Text as RNText, TextProps as RNTextProps, StyleSheet } from 'react-native';

export interface ThemeTextProps extends RNTextProps {
  weight?: '400' | '500' | '600' | '700' | '800' | '900' | 'bold' | 'normal';
}

const getFontFamily = (weight: ThemeTextProps['weight']) => {
  switch (weight) {
    case '500': return 'Inter_500Medium';
    case '600': return 'Inter_600SemiBold';
    case '700': case 'bold': return 'Inter_700Bold';
    case '800': return 'Inter_800ExtraBold';
    case '900': return 'Inter_900Black';
    case '400': case 'normal': default: return 'Inter_400Regular';
  }
};

export const ThemeText: React.FC<ThemeTextProps> = ({ style, weight, ...props }) => {
  // Extract fontWeight from style if not explicitly passed
  let resolvedWeight = weight;
  let flattenedStyle = StyleSheet.flatten(style) || {};
  
  if (!resolvedWeight && flattenedStyle.fontWeight) {
    resolvedWeight = flattenedStyle.fontWeight as any;
  }

  // Remove fontWeight from style to prevent conflicts with custom fonts
  const { fontWeight, ...restStyle } = flattenedStyle as any;

  return (
    <RNText 
      style={[
        { fontFamily: getFontFamily(resolvedWeight) },
        restStyle
      ]} 
      {...props} 
    />
  );
};

export default ThemeText;
