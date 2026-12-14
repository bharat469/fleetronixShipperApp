import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { TextInput } from 'react-native';

// The helpers barrel re-exports the image picker, which needs native modules
jest.mock('../../../helpers/imagePickerHelper', () => ({}));

import { PrimaryDetailsCard } from '../PrimaryDetailsCard';

const baseProps = {
  profile: {
    first_name: 'Vaishali',
    last_name: 'Chandna',
    pan: 'ABCDE1234F',
    mobile: '9999999999',
    email: 'shipper@example.com',
  } as any,
  firstName: 'Vaishali',
  lastName: 'Chandna',
  pan: 'ABCDE1234F',
  mobile: '9999999999',
  email: 'shipper@example.com',
  onFirstNameChange: jest.fn(),
  onLastNameChange: jest.fn(),
  onPanChange: jest.fn(),
  onMobileChange: jest.fn(),
  onEmailChange: jest.fn(),
  onEditPress: jest.fn(),
};

const render = (props: any) => {
  let tree: any;
  act(() => {
    tree = renderer.create(<PrimaryDetailsCard {...baseProps} {...props} />);
  });
  return tree;
};

const textOf = (tree: any) =>
  tree.root
    .findAllByType('Text' as any)
    .map((n: any) => n.props.children)
    .flat(Infinity)
    .join(' ');

describe('PrimaryDetailsCard', () => {
  it('keeps primary details as text in edit mode when readOnly (shipper)', () => {
    const tree = render({ isEditing: true, readOnly: true });
    expect(tree.root.findAllByType(TextInput)).toHaveLength(0);
    const text = textOf(tree);
    expect(text).toContain('Vaishali');
    expect(text).toContain('ABCDE1234F');
    expect(text).toContain('shipper@example.com');
    // Edit/Cancel still toggles edit mode for the other profile sections
    expect(text).toContain('Cancel');
  });

  it('still shows inputs in edit mode by default (transporter unchanged)', () => {
    const tree = render({ isEditing: true });
    expect(tree.root.findAllByType(TextInput).length).toBe(5);
  });

  it('shows text with an Edit button when not editing', () => {
    const tree = render({ isEditing: false, readOnly: true });
    expect(tree.root.findAllByType(TextInput)).toHaveLength(0);
    expect(textOf(tree)).toContain('Edit');
  });
});
