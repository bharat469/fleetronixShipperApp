import React from 'react';
import renderer, { act } from 'react-test-renderer';
import GiveCounterOfferSection from '../GiveCounterOfferSection';

describe('GiveCounterOfferSection', () => {
  it('renders "Give Counter Offer", input with placeholder, and "Submit Counter" button', () => {
    const onChangeAmount = jest.fn();
    const onClose = jest.fn();
    const onSubmit = jest.fn();

    let tree: any;
    act(() => {
      tree = renderer.create(
        <GiveCounterOfferSection
          visible={true}
          amount="3000"
          onChangeAmount={onChangeAmount}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      );
    });

    const textNodes = tree.root.findAllByType('Text' as any);
    const textContents = textNodes.map((n: any) => n.props.children).flat().join(' ');

    expect(textContents).toContain('Give Counter Offer');
    expect(textContents).toContain('Submit Counter');

    const input = tree.root.findByProps({ testID: 'counter-offer-amount-input' });
    expect(input).toBeDefined();
    expect(input.props.placeholder).toBe('Enter counter offer');
    expect(input.props.value).toBe('3000');
  });

  it('triggers onChangeAmount when text is typed into the input', () => {
    const onChangeAmount = jest.fn();
    const onClose = jest.fn();
    const onSubmit = jest.fn();

    let tree: any;
    act(() => {
      tree = renderer.create(
        <GiveCounterOfferSection
          visible={true}
          amount=""
          onChangeAmount={onChangeAmount}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      );
    });

    const input = tree.root.findByProps({ testID: 'counter-offer-amount-input' });
    act(() => {
      input.props.onChangeText('3500');
    });

    expect(onChangeAmount).toHaveBeenCalledWith('3500');
  });

  it('triggers onSubmit when "Submit Counter" is pressed', () => {
    const onChangeAmount = jest.fn();
    const onClose = jest.fn();
    const onSubmit = jest.fn();

    let tree: any;
    act(() => {
      tree = renderer.create(
        <GiveCounterOfferSection
          visible={true}
          amount="3000"
          onChangeAmount={onChangeAmount}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      );
    });

    const submitBtn = tree.root.findByProps({ testID: 'counter-offer-submit-btn' });
    act(() => {
      submitBtn.props.onPress();
    });

    expect(onSubmit).toHaveBeenCalled();
  });

  it('triggers onClose when close button (✕) is pressed', () => {
    const onChangeAmount = jest.fn();
    const onClose = jest.fn();
    const onSubmit = jest.fn();

    let tree: any;
    act(() => {
      tree = renderer.create(
        <GiveCounterOfferSection
          visible={true}
          amount="3000"
          onChangeAmount={onChangeAmount}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      );
    });

    const closeBtn = tree.root.findByProps({ testID: 'counter-offer-close-btn' });
    act(() => {
      closeBtn.props.onPress();
    });

    expect(onClose).toHaveBeenCalled();
  });
});
