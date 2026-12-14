import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { TextInput, TouchableOpacity, Alert, Text } from 'react-native';
import LoginScreen from '../LoginScreen';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
  }),
}));

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: ({ children }: any) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('../../../helpers/imagePickerHelper', () => ({
  openCamera: jest.fn(),
  openGallery: jest.fn(),
  openDocumentPicker: jest.fn(),
}));

const mockSignIn = jest.fn();
let mockIsPending = false;
let mockError: any = null;

jest.mock('../../../hooks/auth/useSignIn', () => ({
  useSignIn: () => ({
    mutate: mockSignIn,
    isPending: mockIsPending,
    error: mockError,
  }),
}));

jest.mock('../../../components/RoleLogo', () => 'RoleLogo');

describe('LoginScreen - Password Visibility Toggle', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsPending = false;
    mockError = null;
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders password input with secureTextEntry=true by default', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<LoginScreen />);
    });

    const inputs = tree!.root.findAllByType(TextInput);
    expect(inputs).toHaveLength(2);

    const passwordInput = inputs.find((i) => i.props.placeholder === 'Password');
    expect(passwordInput).toBeDefined();
    expect(passwordInput!.props.secureTextEntry).toBe(true);
  });

  it('renders the closed-eye icon by default with appropriate accessibility label', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<LoginScreen />);
    });

    const eyeButton = tree!.root.findByProps({ testID: 'password-visibility-toggle' });
    expect(eyeButton).toBeDefined();
    expect(eyeButton.props.accessibilityRole).toBe('button');
    expect(eyeButton.props.accessibilityLabel).toBe('Show password');
  });

  it('toggles secureTextEntry to false and displays open-eye icon when tapped', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<LoginScreen />);
    });

    const eyeButton = tree!.root.findByProps({ testID: 'password-visibility-toggle' });
    let passwordInput = tree!.root.findAllByType(TextInput).find((i) => i.props.placeholder === 'Password');
    expect(passwordInput!.props.secureTextEntry).toBe(true);

    // Tap to show password
    act(() => {
      eyeButton.props.onPress();
    });

    passwordInput = tree!.root.findAllByType(TextInput).find((i) => i.props.placeholder === 'Password');
    expect(passwordInput!.props.secureTextEntry).toBe(false);

    const updatedEyeButton = tree!.root.findByProps({ testID: 'password-visibility-toggle' });
    expect(updatedEyeButton.props.accessibilityLabel).toBe('Hide password');
  });

  it('toggles back to secureTextEntry=true when tapped a second time', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<LoginScreen />);
    });

    const eyeButton = tree!.root.findByProps({ testID: 'password-visibility-toggle' });

    // 1st tap: Show
    act(() => {
      eyeButton.props.onPress();
    });
    let passwordInput = tree!.root.findAllByType(TextInput).find((i) => i.props.placeholder === 'Password');
    expect(passwordInput!.props.secureTextEntry).toBe(false);

    // 2nd tap: Hide
    act(() => {
      eyeButton.props.onPress();
    });
    passwordInput = tree!.root.findAllByType(TextInput).find((i) => i.props.placeholder === 'Password');
    expect(passwordInput!.props.secureTextEntry).toBe(true);

    const updatedEyeButton = tree!.root.findByProps({ testID: 'password-visibility-toggle' });
    expect(updatedEyeButton.props.accessibilityLabel).toBe('Show password');
  });

  it('preserves password value and text intact when toggling visibility', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<LoginScreen />);
    });

    let passwordInput = tree!.root.findAllByType(TextInput).find((i) => i.props.placeholder === 'Password');

    // Enter password
    act(() => {
      passwordInput!.props.onChangeText('MySecretPass@123');
    });

    passwordInput = tree!.root.findAllByType(TextInput).find((i) => i.props.placeholder === 'Password');
    expect(passwordInput!.props.value).toBe('MySecretPass@123');
    expect(passwordInput!.props.secureTextEntry).toBe(true);

    // Toggle visibility
    const eyeButton = tree!.root.findByProps({ testID: 'password-visibility-toggle' });
    act(() => {
      eyeButton.props.onPress();
    });

    passwordInput = tree!.root.findAllByType(TextInput).find((i) => i.props.placeholder === 'Password');
    expect(passwordInput!.props.value).toBe('MySecretPass@123');
    expect(passwordInput!.props.secureTextEntry).toBe(false);

    // Toggle back
    act(() => {
      eyeButton.props.onPress();
    });

    passwordInput = tree!.root.findAllByType(TextInput).find((i) => i.props.placeholder === 'Password');
    expect(passwordInput!.props.value).toBe('MySecretPass@123');
    expect(passwordInput!.props.secureTextEntry).toBe(true);
  });

  it('validates empty email and password properly without submitting', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<LoginScreen />);
    });

    // Clear both inputs
    act(() => {
      const emailInput = tree!.root.findAllByType(TextInput).find((i) => i.props.placeholder === 'Email or Phone');
      const passwordInput = tree!.root.findAllByType(TextInput).find((i) => i.props.placeholder === 'Password');
      emailInput!.props.onChangeText('');
      passwordInput!.props.onChangeText('');
    });

    const signInButton = tree!.root.findAllByType(TouchableOpacity).find((t) => {
      const text = t.findAllByType(Text).find((txt) => txt.props.children === 'Sign in');
      return Boolean(text);
    });

    // Both empty
    act(() => {
      signInButton!.props.onPress();
    });
    expect(Alert.alert).toHaveBeenCalledWith('Validation Error', 'Please enter your email address.');
    expect(mockSignIn).not.toHaveBeenCalled();

    // Fill email only
    act(() => {
      const emailInput = tree!.root.findAllByType(TextInput).find((i) => i.props.placeholder === 'Email or Phone');
      emailInput!.props.onChangeText('test@example.com');
    });
    act(() => {
      const btn = tree!.root.findAllByType(TouchableOpacity).find((t) => {
        const text = t.findAllByType(Text).find((txt) => txt.props.children === 'Sign in');
        return Boolean(text);
      });
      btn!.props.onPress();
    });
    expect(Alert.alert).toHaveBeenCalledWith('Validation Error', 'Please enter your password.');
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('calls signIn with trimmed email and intact password on submit', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<LoginScreen />);
    });

    act(() => {
      const emailInput = tree!.root.findAllByType(TextInput).find((i) => i.props.placeholder === 'Email or Phone');
      emailInput!.props.onChangeText('  user@fleetronix.com  ');
    });

    act(() => {
      const passwordInput = tree!.root.findAllByType(TextInput).find((i) => i.props.placeholder === 'Password');
      passwordInput!.props.onChangeText('Password#2026');
    });

    // Toggle to visible
    act(() => {
      const eyeButton = tree!.root.findByProps({ testID: 'password-visibility-toggle' });
      eyeButton.props.onPress();
    });

    // Submit
    act(() => {
      const signInButton = tree!.root.findAllByType(TouchableOpacity).find((t) => {
        const text = t.findAllByType(Text).find((txt) => txt.props.children === 'Sign in');
        return Boolean(text);
      });
      signInButton!.props.onPress();
    });

    expect(mockSignIn).toHaveBeenCalledWith({
      email: 'user@fleetronix.com',
      password: 'Password#2026',
    });
  });

  it('navigates to SignUp screen when Create Account is tapped', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<LoginScreen />);
    });

    const createAccountButton = tree!.root.findAllByType(TouchableOpacity).find((t) => {
      const text = t.findAllByType(Text).find((txt) => txt.props.children === 'Create an account');
      return Boolean(text);
    });

    act(() => {
      createAccountButton!.props.onPress();
    });

    expect(mockNavigate).toHaveBeenCalledWith('SignUp');
  });
});
