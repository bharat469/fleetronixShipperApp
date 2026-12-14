import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import LoadChatScreen, { toAttachmentPreview } from '../LoadChatScreen';
import DocumentPreviewModal from '../../../components/shipments/DocumentPreviewModal';
import loadsApi from '../../../api/loadsApi';

const LOAD_ID = '6a7b1bc74fa1326d7151ca83';

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: jest.fn(), navigate: jest.fn() }),
  useRoute: () => ({ params: { loadId: '6a7b1bc74fa1326d7151ca83', load_id: '6a7b1bc74fa1326d7151ca83' } }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  SafeAreaView: ({ children }: any) => children,
}));
jest.mock('../../../store', () => ({
  useAppSelector: (selector: any) =>
    selector({ auth: { user: { user_id: 'transporter-1', first_name: 'Saqib', role: 'transporter' } } }),
}));
jest.mock('../../../helpers/imagePickerHelper', () => ({
  openCamera: jest.fn(),
  openGallery: jest.fn(),
  openDocumentPicker: jest.fn(),
}));
jest.mock('../../../api/loadsApi', () => ({
  getMessages: jest.fn(),
  sendMessage: jest.fn(),
  respondToQuote: jest.fn(),
  respondToQuoteRequest: jest.fn(),
  setUserRole: jest.fn(),
  getUserRole: jest.fn(),
}));

const IMAGE_URL = 'https://cdn.example.com/chat/truck-photo.jpg';
const PDF_URL = 'https://cdn.example.com/chat/invoice%20123.pdf';

const messages = [
  {
    _id: 'm1',
    from_role: 'shipper',
    from_user_id: 'shipper-1',
    text: 'Photo',
    attachments: [IMAGE_URL],
    created_at: new Date().toISOString(),
  },
  {
    _id: 'm2',
    from_role: 'shipper',
    from_user_id: 'shipper-1',
    text: 'Invoice',
    attachments: [PDF_URL],
    created_at: new Date().toISOString(),
  },
];

const renderChat = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(['load-chat', LOAD_ID], {
    pages: [{ raw: null, messages, page: 1 }],
    pageParams: [1],
  });
  let tree: any;
  act(() => {
    tree = renderer.create(
      <QueryClientProvider client={queryClient}>
        <LoadChatScreen />
      </QueryClientProvider>
    );
  });
  return tree;
};

const viewer = (tree: any) => tree.root.findByType(DocumentPreviewModal);

describe('Chat attachments open full screen', () => {
  beforeEach(() => {
    (loadsApi.getMessages as jest.Mock).mockResolvedValue({ messages, total: 2, page: 1 });
  });

  it('opens a tapped image in the full-screen viewer as an image', () => {
    const tree = renderChat();
    expect(viewer(tree).props.visible).toBe(false);

    const imageAttachment = tree.root
      .findAll((n: any) => n.props.accessibilityLabel === 'Open image full screen' && typeof n.props.onPress === 'function')
      .pop();
    act(() => imageAttachment.props.onPress());

    expect(viewer(tree).props.visible).toBe(true);
    expect(viewer(tree).props.document).toMatchObject({ uri: IMAGE_URL, type: 'image/*' });
  });

  it('opens a tapped document full screen as a PDF, and closes again', () => {
    const tree = renderChat();
    const docAttachment = tree.root
      .findAll((n: any) => n.props.accessibilityLabel === 'Open document full screen' && typeof n.props.onPress === 'function')
      .pop();
    act(() => docAttachment.props.onPress());

    expect(viewer(tree).props.visible).toBe(true);
    expect(viewer(tree).props.document).toMatchObject({ uri: PDF_URL, type: 'application/pdf', name: 'invoice 123.pdf' });

    act(() => viewer(tree).props.onClose());
    expect(viewer(tree).props.visible).toBe(false);
  });
});

describe('toAttachmentPreview', () => {
  it('derives name and type from the URL', () => {
    expect(toAttachmentPreview('https://x/a/report.PDF?sig=1', false)).toEqual({
      uri: 'https://x/a/report.PDF?sig=1',
      name: 'report.PDF',
      type: 'application/pdf',
    });
    expect(toAttachmentPreview('https://x/a/notes.docx', false).type).toBe('application/octet-stream');
    expect(toAttachmentPreview('https://x/a/p.jpg', true).type).toBe('image/*');
  });
});
