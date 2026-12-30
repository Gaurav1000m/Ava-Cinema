/**
 * Safely navigates back in the stack, falling back to the Home tab
 * when there is no previous route (e.g., deep link or web reload).
 */
export function safeGoBack(navigation: any) {
  if (!navigation) return;
  if (typeof navigation.canGoBack === 'function' && navigation.canGoBack()) {
    navigation.goBack();
    return;
  }
  navigation.navigate('MainTabs', { screen: 'Home' });
}
