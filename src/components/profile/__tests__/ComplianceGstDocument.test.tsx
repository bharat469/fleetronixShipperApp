import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Image } from 'react-native';

jest.mock('../../../helpers/imagePickerHelper', () => ({}));
jest.mock('../../../config/env', () => ({ ENV: { API_HOST: 'http://163.128.208.107:8009' } }));

import ComplianceSection from '../ComplianceSection';

const host = 'http://163.128.208.107:8009';
const carrierPath = '/uploads/transporter/6a5dac9d/carrier_liability_insurance/a77477e8.png';

const imageUris = (tree: any): string[] =>
  tree.root.findAllByType(Image).map((n: any) => n.props.source?.uri);

const render = (props: any) => {
  let tree: any;
  act(() => {
    tree = renderer.create(<ComplianceSection {...props} />);
  });
  return tree;
};

describe('Compliance GST document', () => {
  it('shows the transporter GST file stored as carrier_liability_insurance, and it is viewable', () => {
    const tree = render({
      profile: {
        gst: { status: 'approved' },
        compliance: { carrier_liability_insurance: carrierPath },
      } as any,
    });
    expect(imageUris(tree)).toContain(`${host}${carrierPath}`);
    const texts = tree.root.findAllByType('Text' as any).map((n: any) => [].concat(n.props.children).join(''));
    expect(texts).toContain('Tap to preview file');
  });

  it('prefers gst_document when present (shipper unchanged)', () => {
    const tree = render({
      profile: {
        gst: { status: 'approved' },
        compliance: { gst_document: '/uploads/shipper/gst.png', carrier_liability_insurance: carrierPath },
      } as any,
    });
    expect(imageUris(tree)).toContain(`${host}/uploads/shipper/gst.png`);
    expect(imageUris(tree)).not.toContain(`${host}${carrierPath}`);
  });

  it('shows a freshly picked file before save', () => {
    const tree = render({
      profile: { compliance: { carrier_liability_insurance: carrierPath } } as any,
      pickedDocs: { gst: { uri: 'file:///new.png', name: 'new.png', type: 'image/png' }, business_license: null, aadhar: null },
    });
    expect(imageUris(tree)).toContain('file:///new.png');
  });
});
