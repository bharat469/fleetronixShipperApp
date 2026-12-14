import React from 'react';
import { Image, ImageStyle, StyleProp } from 'react-native';
import Svg, { Path, Circle, Rect, Polygon } from 'react-native-svg';

/**
 * Native Right Arrow SVG Component
 */
export const RightArrowIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 20,
  height = 20,
  color = '#FFFFFF',
}) => (
  <Svg width={width} height={height} viewBox="0 0 20 20" fill="none">
    <Path
      d="M4 10H16M16 10L11 5M16 10L11 15"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Native Truck / Transporter SVG Icon
 */
export const TruckIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#CA1C24',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M1 4H15V15H1V4Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    <Path d="M15 8H19L22 12V15H15V8Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    <Circle cx="5.5" cy="18.5" r="2.5" fill={color} />
    <Circle cx="17.5" cy="18.5" r="2.5" fill={color} />
  </Svg>
);

/**
 * Native Shipper / Cargo SVG Icon
 */
export const ShipperIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#D7A1A4',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M21 8L12 3L3 8V16L12 21L21 16V8Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    <Path d="M3 8L12 13L21 8" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    <Path d="M12 13V21" stroke={color} strokeWidth="2" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Check Circle SVG Icon
 */
export const CheckCircleIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#CA1C24',
}) => (
  <Svg width={width} height={height} viewBox="0 0 16 16" fill="none">
    <Circle cx="8" cy="8" r="8" fill={color} />
    <Path d="M4.5 8L7 10.5L11.5 5.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native GoDriver SVG Component
 */
export const GoDriverIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 134,
  height = 22,
  color = '#B32222',
}) => (
  <Svg width={width} height={height} viewBox="0 0 134 22" fill="none">
    <Path d="M122.762 21.1669C122.548 21.1669 122.375 20.9936 122.375 20.7798V7.41359C122.375 7.19979 122.548 7.02647 122.762 7.02647H127.019C127.233 7.02647 127.407 7.19979 127.407 7.41359V20.7798C127.407 20.9936 127.233 21.1669 127.019 21.1669H122.762ZM127.493 12.6466C127.418 12.9674 127.021 13.1487 126.769 12.9358L125.354 11.7384C125.232 11.6348 125.185 11.4661 125.241 11.3158C125.789 9.84001 126.501 8.71867 127.378 7.95182C128.303 7.14214 129.508 6.7373 130.992 6.7373C131.667 6.7373 132.245 6.82406 132.727 6.99756C133.12 7.13345 133.465 7.32849 133.763 7.58265C133.907 7.70499 133.917 7.91756 133.804 8.0685L131.363 11.3312C131.216 11.5274 130.92 11.5394 130.703 11.4267C130.615 11.3814 130.519 11.3413 130.414 11.3062C130.144 11.1905 129.836 11.1327 129.489 11.1327C128.833 11.1327 128.322 11.3351 127.956 11.74C127.735 11.9722 127.581 12.2744 127.493 12.6466Z" fill={color}/>
    <Path d="M113.507 21.4852C111.926 21.4852 110.528 21.1768 109.314 20.5599C108.099 19.9237 107.145 19.0465 106.451 17.9284C105.757 16.8103 105.41 15.5283 105.41 14.0824C105.41 12.6559 105.748 11.3932 106.422 10.2943C107.097 9.17619 108.013 8.29904 109.169 7.66287C110.345 7.00741 111.666 6.67969 113.131 6.67969C114.558 6.67969 115.82 6.98814 116.919 7.60503C118.037 8.20265 118.905 9.04125 119.522 10.1208C120.158 11.1811 120.476 12.3956 120.476 13.7644C120.476 14.0535 120.457 14.3523 120.418 14.6608C120.404 14.8742 120.369 15.1139 120.312 15.3798C120.276 15.5529 120.121 15.6735 119.944 15.6743L108.17 15.7289C107.956 15.7299 107.781 15.5563 107.781 15.3418V12.8759C107.781 12.6634 107.953 12.4906 108.165 12.4888L116.884 12.4166C117.274 12.4133 117.424 12.9239 117.093 13.1315L116.57 13.4601C116.316 13.6198 115.983 13.4415 115.95 13.1431C115.896 12.6535 115.795 12.234 115.647 11.8848C115.435 11.3642 115.126 10.969 114.721 10.6992C114.317 10.4293 113.806 10.2943 113.189 10.2943C112.553 10.2943 112.003 10.4485 111.541 10.757C111.078 11.0654 110.721 11.4992 110.471 12.0583C110.22 12.6173 110.095 13.292 110.095 14.0824C110.095 14.8921 110.23 15.5861 110.5 16.1645C110.769 16.7235 111.155 17.1477 111.656 17.4368C112.157 17.726 112.774 17.8706 113.507 17.8706C114.201 17.8706 114.808 17.7549 115.329 17.5236C115.751 17.3427 116.137 17.0852 116.489 16.7511C116.651 16.5971 116.908 16.5874 117.066 16.7454L119.149 18.8286C119.294 18.9728 119.302 19.2053 119.159 19.3512C118.514 20.0109 117.748 20.5199 116.861 20.8779C115.878 21.2828 114.76 21.4852 113.507 21.4852Z" fill={color}/>
    <Path d="M95.3147 21.1668C95.1572 21.1668 95.0155 21.0714 94.9561 20.9256L89.5167 7.5594C89.4131 7.30482 89.6004 7.02637 89.8753 7.02637H94.3926C94.5625 7.02637 94.7125 7.13711 94.7625 7.29945L98.1964 18.439C98.2731 18.688 98.087 18.9402 97.8264 18.9402H96.8209C96.5608 18.9402 96.3747 18.6887 96.4507 18.4398L99.8575 7.30027C99.9073 7.13752 100.058 7.02637 100.228 7.02637H104.687C104.961 7.02637 105.149 7.30482 105.045 7.5594L99.6057 20.9256C99.5463 21.0714 99.4046 21.1668 99.2471 21.1668H95.3147Z" fill={color}/>
    <Path d="M83.1991 21.1673C82.9853 21.1673 82.812 20.9939 82.812 20.7801V7.41396C82.812 7.20016 82.9853 7.02684 83.1991 7.02684H87.4853C87.6991 7.02684 87.8724 7.20016 87.8724 7.41396V20.7801C87.8724 20.9939 87.6991 21.1673 87.4853 21.1673H83.1991ZM85.3277 5.37857C84.5759 5.37857 83.9494 5.12795 83.4481 4.62672C82.9469 4.10622 82.6963 3.4604 82.6963 2.68928C82.6963 1.93744 82.9469 1.30127 83.4481 0.78076C83.9494 0.260253 84.5759 0 85.3277 0C86.1181 0 86.7543 0.260253 87.2363 0.78076C87.7375 1.30127 87.9881 1.93744 87.9881 2.68928C87.9881 3.4604 87.7375 4.10622 87.2363 4.62672C86.7543 5.12795 86.1181 5.37857 85.3277 5.37857Z" fill={color}/>
    <Path d="M70.6332 21.1669C70.4194 21.1669 70.2461 20.9936 70.2461 20.7798V7.41359C70.2461 7.19979 70.4194 7.02647 70.6332 7.02647H74.8905C75.1043 7.02647 75.2777 7.19979 75.2777 7.41359V20.7798C75.2777 20.9936 75.1043 21.1669 74.8905 21.1669H70.6332ZM75.3645 12.6466C75.2889 12.9674 74.8921 13.1487 74.6405 12.9358L73.2253 11.7384C73.1029 11.6348 73.0566 11.4661 73.1124 11.3158C73.6602 9.84001 74.3723 8.71867 75.2487 7.95182C76.1741 7.14214 77.379 6.7373 78.8634 6.7373C79.5381 6.7373 80.1164 6.82406 80.5984 6.99756C80.991 7.13345 81.3363 7.32849 81.6342 7.58265C81.7777 7.70499 81.7882 7.91756 81.6753 8.0685L79.2343 11.3312C79.0875 11.5274 78.7913 11.5394 78.5738 11.4267C78.4865 11.3814 78.3902 11.3413 78.285 11.3062C78.0151 11.1905 77.7067 11.1327 77.3597 11.1327C76.7042 11.1327 76.1934 11.3351 75.8271 11.74C75.6064 11.9722 75.4522 12.2744 75.3645 12.6466Z" fill={color}/>
    <Path d="M34.5322 0C36.1346 8.7642e-05 37.6106 0.27411 38.959 0.821289C40.3072 1.34893 41.48 2.10118 42.4766 3.07812C43.4733 4.05534 44.2457 5.19936 44.793 6.50879C45.3597 7.81823 45.6436 9.23536 45.6436 10.7598C45.6435 12.2842 45.3597 13.7013 44.793 15.0107C44.2457 16.3201 43.4732 17.473 42.4766 18.4697C41.4799 19.4469 40.3074 20.2096 38.959 20.7568C37.6301 21.2845 36.1737 21.5487 34.5908 21.5488C32.9883 21.5488 31.5116 21.2747 30.1631 20.7275C28.8148 20.1803 27.6324 19.4175 26.6162 18.4404C25.6195 17.4632 24.8373 16.3201 24.2705 15.0107C23.7037 13.6817 23.4209 12.2549 23.4209 10.7305C23.4209 9.20605 23.694 7.7987 24.2412 6.50879C24.808 5.19933 25.5902 4.05534 26.5869 3.07812C27.5835 2.10118 28.7563 1.34893 30.1045 0.821289C31.453 0.274125 32.9297 0 34.5322 0ZM37.123 11.4111L36.0664 12.4443C35.6349 12.8663 35.0625 13.7157 34.4541 13.7158C33.8456 13.7158 33.2719 12.8662 32.8408 12.4443L31.7949 11.4219C31.7505 11.3774 31.707 11.3313 31.665 11.2852L29.6289 12.4775C29.5012 12.5522 29.4227 12.689 29.4219 12.8369C29.4212 12.9848 29.498 13.122 29.625 13.1982L33.7607 15.6797C33.9741 15.808 34.2147 15.872 34.4541 15.8721C34.6935 15.8721 34.9336 15.808 35.1475 15.6797L39.2832 13.1982C39.4096 13.1224 39.487 12.9852 39.4863 12.8369C39.4855 12.6894 39.4071 12.5517 39.2793 12.4766L37.2432 11.2852C37.2042 11.3278 37.1641 11.3701 37.123 11.4111ZM34.4541 5.80762C33.6699 5.80762 32.9323 6.1126 32.3779 6.66699C31.2336 7.81144 31.234 9.67354 32.3818 10.8213L33.4277 12.0293C33.7108 12.3061 34.0825 12.4443 34.4541 12.4443C34.8256 12.4443 35.1974 12.306 35.4805 12.0293L36.5293 10.8184C37.0837 10.264 37.3896 9.52639 37.3896 8.74219C37.3896 7.95802 37.0837 7.22178 36.5293 6.66699C35.9753 6.11264 35.2383 5.80765 34.4541 5.80762ZM34.4541 7.48047C35.1489 7.48055 35.7118 8.04355 35.7119 8.73828C35.7119 9.43312 35.1489 9.99699 34.4541 9.99707C33.7592 9.99707 33.1963 9.43316 33.1963 8.73828C33.1964 8.04351 33.7593 7.48047 34.4541 7.48047Z" fill={color}/>
    <Path d="M6.68445 20.6983C8.03307 21.226 9.49896 21.4899 11.0821 21.4899C13.193 21.4899 15.04 21.0501 16.6232 20.1706C18.2259 19.2715 19.4768 17.962 20.3759 16.242C21.2749 14.522 21.7245 12.4209 21.7245 9.9387V9.48461C21.7245 9.27081 21.5512 9.0975 21.3374 9.0975H16.9574C16.7027 9.0975 16.5128 9.3395 16.5588 9.58995C16.6898 10.3036 16.8538 11.667 16.4912 12.8272C16.2369 13.6412 15.9015 14.1619 15.8204 14.281C15.8085 14.2985 15.7975 14.3167 15.7879 14.3356C15.3777 15.1425 14.7766 15.7584 13.9846 16.1834C13.2028 16.6134 12.2451 16.8284 11.1114 16.8284C9.97782 16.8284 8.97124 16.5743 8.09171 16.0661C7.23172 15.5579 6.54764 14.8445 6.03946 13.9259C5.55083 13.0073 5.30652 11.9421 5.30652 10.7303C5.30652 9.51848 5.57038 8.46304 6.0981 7.56396C6.62582 6.66489 7.32944 5.97103 8.20898 5.4824C9.10806 4.97423 10.1244 4.72014 11.258 4.72014C12.3721 4.72014 13.3494 4.93514 14.1898 5.36513C14.9206 5.72203 15.5997 6.24149 16.227 6.9235C16.3809 7.09078 16.6443 7.10312 16.805 6.94241L19.777 3.97037C19.9173 3.83003 19.9295 3.60563 19.7982 3.45682C18.8926 2.43077 17.7463 1.62053 16.3593 1.0261C14.8543 0.361565 13.1735 0.0292969 11.3167 0.0292969C9.75305 0.0292969 8.27738 0.302929 6.88968 0.850194C5.52151 1.37791 4.31949 2.1304 3.28359 3.10766C2.2477 4.06538 1.43657 5.199 0.850215 6.50852C0.283405 7.79851 0 9.21553 0 10.7596C0 12.2841 0.273632 13.7011 0.820898 15.0107C1.38771 16.3007 2.16952 17.4343 3.16632 18.4115C4.18267 19.3888 5.35538 20.1511 6.68445 20.6983Z" fill={color}/>
    <Path d="M17.8076 13.9365H8.5166C8.30308 13.9364 8.13014 13.7633 8.12988 13.5498V9.48438C8.13 9.27076 8.30299 9.09779 8.5166 9.09766H17.8076V13.9365ZM12.5928 12.7559C12.5865 12.7883 12.582 12.822 12.582 12.8564C12.5822 13.1335 12.788 13.3583 13.042 13.3584C13.2961 13.3584 13.5018 13.1336 13.502 12.8564C13.502 12.8219 13.4975 12.7884 13.4912 12.7559H12.5928ZM15.1699 12.7559C15.1637 12.7884 15.1592 12.8219 15.1592 12.8564C15.1593 13.1336 15.3651 13.3584 15.6191 13.3584C15.8731 13.3583 16.0789 13.1335 16.0791 12.8564C16.0791 12.822 16.0746 12.7883 16.0684 12.7559H15.1699ZM12.582 9.67676C12.2776 9.67676 12.0303 9.9472 12.0303 10.2793V12.3545H14.791V10.2793C14.791 9.9472 14.5427 9.67676 14.2383 9.67676H12.582ZM15.1592 11.3506V12.3545H16.4473V11.3506H15.1592ZM10.375 11.1514C10.1715 11.1514 10.0068 11.317 10.0068 11.5205C10.0071 11.7238 10.1717 11.8886 10.375 11.8887H11.2959C11.4993 11.8887 11.6648 11.7238 11.665 11.5205C11.665 11.317 11.4994 11.1514 11.2959 11.1514H10.375ZM13.9658 10.5127C14.0418 10.43 14.172 10.4299 14.248 10.5127C14.3152 10.586 14.3152 10.6981 14.248 10.7715L13.5947 11.4854C13.5229 11.5637 13.4282 11.6025 13.334 11.6025C13.2399 11.6025 13.1459 11.5635 13.0742 11.4854L12.7012 11.0781C12.6339 11.0048 12.6339 10.8927 12.7012 10.8193C12.7772 10.7364 12.9074 10.7364 12.9834 10.8193L13.1387 10.9883C13.2437 11.1028 13.4242 11.1027 13.5293 10.9883L13.9658 10.5127ZM15.1592 9.74414V10.9482H16.4473V10.748C16.4473 10.1947 16.0346 9.74442 15.5273 9.74414H15.1592ZM9.27051 9.85938C9.06715 9.85938 8.90159 10.0242 8.90137 10.2275C8.90137 10.431 9.06701 10.5967 9.27051 10.5967H11.2969C11.5003 10.5966 11.665 10.431 11.665 10.2275C11.6648 10.0243 11.5002 9.85942 11.2969 9.85938H9.27051Z" fill={color}/>
    <Path d="M57.0381 0.665039C58.6181 0.665077 60.0746 0.916189 61.4043 1.41699C62.7337 1.89867 63.8912 2.59371 64.874 3.49902C65.8567 4.40467 66.6185 5.48595 67.1582 6.73828C67.7171 7.99091 67.9969 9.38002 67.9971 10.9023C67.997 12.4441 67.7169 13.842 67.1582 15.0947C66.6184 16.3477 65.8571 17.4279 64.874 18.334C63.8909 19.2399 62.7343 19.9432 61.4043 20.4443C60.0936 20.9261 58.657 21.168 57.0957 21.168H49.5244C49.2723 21.1671 49.0666 20.9622 49.0664 20.71V1.12305C49.0675 0.871497 49.2728 0.66587 49.5244 0.665039H57.0381ZM58.3291 5.61816C57.2955 5.61817 56.2852 5.92482 55.4258 6.49902C54.5664 7.07327 53.8965 7.88978 53.501 8.84473C53.1055 9.79963 53.0015 10.8506 53.2031 11.8643C53.4048 12.8779 53.903 13.8092 54.6338 14.54C55.3646 15.2708 56.2959 15.7681 57.3096 15.9697C58.3233 16.1714 59.3742 16.0684 60.3291 15.6729C61.284 15.2773 62.1006 14.6075 62.6748 13.748C63.249 12.8887 63.5556 11.8782 63.5557 10.8447C63.5542 9.45914 63.0022 8.13015 62.0225 7.15039C61.0427 6.17086 59.7145 5.61966 58.3291 5.61816ZM62.2461 10.9795C62.2151 11.8436 61.8993 12.6733 61.3486 13.3398C60.7979 14.0064 60.0429 14.4726 59.2002 14.666V13.4629C59.2006 13.174 59.2728 12.8898 59.4102 12.6357L59.6826 12.1338C59.8044 11.9089 59.974 11.7134 60.1797 11.5615C60.3852 11.4098 60.6216 11.3051 60.8721 11.2549L62.2461 10.9795ZM55.7861 11.2529C56.0366 11.3031 56.273 11.4079 56.4785 11.5596C56.6842 11.7114 56.8539 11.907 56.9756 12.1318L57.248 12.6338C57.3854 12.8878 57.4576 13.1721 57.458 13.4609V14.665C56.6154 14.4716 55.8603 14.0053 55.3096 13.3389C54.7589 12.6724 54.4432 11.8425 54.4121 10.9785L55.7861 11.2529ZM58.3291 6.9248C59.1025 6.92555 59.8584 7.15504 60.502 7.58398C61.1455 8.01293 61.648 8.62236 61.9463 9.33594L59.2109 9.88281C58.6086 10.003 57.9881 10.003 57.3857 9.88281L54.707 9.34668C55.004 8.63044 55.5068 8.01794 56.1514 7.58691C56.7959 7.15596 57.5537 6.9256 58.3291 6.9248Z" fill={color}/>
  </Svg>
);

/**
 * Native Red Cross (X) SVG Icon
 */
export const RedCrossIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#CA1C24',
}) => (
  <Svg width={width} height={height} viewBox="0 0 16 16" fill="none">
    <Path d="M4 4L12 12M12 4L4 12" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Green Check SVG Icon
 */
export const GreenCheckIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#2E7D32',
}) => (
  <Svg width={width} height={height} viewBox="0 0 16 16" fill="none">
    <Path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Camera SVG Icon
 */
export const CameraIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#2C3137',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M23 19C23 19.5304 22.7893 20.0391 22.4142 20.4142C22.0391 20.7893 21.5304 21 21 21H3C2.46957 21 1.96086 20.7893 1.58579 20.4142C1.21071 20.0391 1 19.5304 1 19V8C1 7.46957 1.21071 6.96086 1.58579 6.58579C1.96086 6.21071 2.46957 6 3 6H7L9 3H15L17 6H21C21.5304 6 22.0391 6.21071 22.4142 6.58579C22.7893 6.96086 23 7.46957 23 8V19Z"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx="12" cy="13" r="4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Gallery / Image SVG Icon
 */
export const GalleryIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#2C3137',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 3H5C3.89543 3 3 3.89543 3 5V19C3 20.1046 3.89543 21 5 21H19C20.1046 21 21 20.1046 21 19V5C21 3.89543 20.1046 3 19 3Z"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx="8.5" cy="8.5" r="1.5" fill={color} />
    <Path d="M21 15L16 10L5 21" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Eye SVG Icon
 */
export const EyeIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#9E9E9E',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M1 12S5 4 12 4S23 12 23 12S19 20 12 20S1 12 1 12Z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Eye Off SVG Icon
 */
export const EyeOffIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#9E9E9E',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M17.94 17.94A10.07 10.07 0 0 1 12 20C5 20 1 12 1 12A18.45 18.45 0 0 1 5.06 6.06M9.9 4.24A9.12 9.12 0 0 1 12 4C19 4 23 12 23 12A18.5 18.5 0 0 1 19.73 16.27M1 1L23 23" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Checkmark Small SVG Icon
 */
export const CheckmarkSmallIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 14,
  height = 14,
  color = '#2E7D32',
}) => (
  <Svg width={width} height={height} viewBox="0 0 16 16" fill="none">
    <Path d="M3.5 8.5L6.5 11.5L12.5 4.5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Cloud Check SVG Icon for File Upload
 */
export const CloudCheckIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 56,
  height = 46,
  color = '#2C3137',
}) => (
  <Svg width={width} height={height} viewBox="0 0 56 46" fill="none">
    <Path
      d="M42 20C41 11.5 33.7 5 24.5 5C16.8 5 10.2 9.5 7.6 16.1C3.3 17.2 0 20.8 0 25.3C0 30.6 4.4 35 9.8 35H20"
      stroke={color}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M28 36L35 42L49 26"
      stroke={color}
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Cloud Upload SVG Icon
 */
export const CloudUploadIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 24,
  height = 24,
  color = '#CA1C24',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Native Scalloped Red Tick Badge SVG Icon
 */
export const TickIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 96,
  height = 96,
}) => (
  <Svg width={width} height={height} viewBox="-4 -4 112 112" fill="none">
    <Path
      d="M46.6734 4.60445C49.7322 1.9603 54.2678 1.9603 57.3266 4.60445C59.4967 6.48032 62.4936 7.07643 65.2163 6.17381C69.0542 4.90151 73.2445 6.63717 75.0587 10.2506C76.3457 12.8142 78.8863 14.5117 81.7472 14.7198C85.7799 15.013 88.987 18.2201 89.2802 22.2528C89.4883 25.1137 91.1858 27.6543 93.7494 28.9413C97.3628 30.7555 99.0985 34.9458 97.8262 38.7837C96.9236 41.5064 97.5197 44.5033 99.3955 46.6734C102.04 49.7322 102.04 54.2678 99.3955 57.3266C97.5197 59.4967 96.9236 62.4936 97.8262 65.2163C99.0985 69.0542 97.3628 73.2445 93.7494 75.0587C91.1858 76.3457 89.4883 78.8863 89.2802 81.7472C88.987 85.7799 85.7799 88.987 81.7472 89.2802C78.8863 89.4883 76.3457 91.1858 75.0587 93.7494C73.2445 97.3628 69.0542 99.0985 65.2163 97.8262C62.4936 96.9236 59.4967 97.5197 57.3266 99.3955C54.2678 102.04 49.7322 102.04 46.6734 99.3955C44.5033 97.5197 41.5064 96.9236 38.7837 97.8262C34.9458 99.0985 30.7555 97.3628 28.9413 93.7494C27.6543 91.1858 25.1137 89.4883 22.2528 89.2802C18.2201 88.987 15.013 85.7799 14.7198 81.7472C14.5117 78.8863 12.8142 76.3457 10.2506 75.0587C6.63717 73.2445 4.90151 69.0542 6.17381 65.2163C7.07643 62.4936 6.48032 59.4967 4.60445 57.3266C1.9603 54.2678 1.9603 49.7322 4.60445 46.6734C6.48032 44.5033 7.07643 41.5064 6.17381 38.7837C4.90151 34.9458 6.63718 30.7555 10.2506 28.9413C12.8142 27.6543 14.5117 25.1137 14.7198 22.2528C15.013 18.2201 18.2201 15.013 22.2528 14.7198C25.1137 14.5117 27.6543 12.8142 28.9413 10.2506C30.7555 6.63718 34.9458 4.90151 38.7837 6.17381C41.5064 7.07643 44.5033 6.48032 46.6734 4.60445Z"
      fill="#CA2027"
    />
    <Circle cx="52.0001" cy="51.9996" r="37.3668" fill="#FCE8E8" />
    <Path
      d="M40.2407 52.2611L48.0821 60.1003L63.7583 44.4219"
      stroke="#CA2027"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Native Menu (Hamburger) SVG Icon
 */
export const MenuIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 22,
  height = 22,
  color = '#2C3137',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M3 6H21M3 12H21M3 18H21" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Bell / Notification SVG Icon
 */
export const BellIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 22,
  height = 22,
  color = '#2C3137',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M18 8A6 6 0 0 0 6 8C6 15 3 17 3 17H21C21 17 18 15 18 8Z"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M13.73 21A2 2 0 0 1 10.27 21" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Search SVG Icon
 */
export const SearchIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 22,
  height = 22,
  color = '#2C3137',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Circle cx="11" cy="11" r="8" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M21 21L16.65 16.65" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native User / Profile Avatar SVG Icon
 */
export const UserIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 22,
  height = 22,
  color = '#2C3137',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M20 21V19A4 4 0 0 0 16 15H8A4 4 0 0 0 4 19V21" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="12" cy="7" r="4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Weight / Sack Cargo SVG Icon
 */
export const WeightIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#16A34A',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M6 20H18L16.5 11H7.5L6 20Z" stroke={color} strokeWidth="2" strokeLinejoin="round" />
    <Path d="M9 11V6A3 3 0 0 1 15 6V11" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Material / Box Package SVG Icon
 */
export const MaterialIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#5F6365',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M21 16V8A2 2 0 0 0 20 6.27L13 2.27A2 2 0 0 0 11 2.27L4 6.27A2 2 0 0 0 3 8V16A2 2 0 0 0 4 17.73L11 21.73A2 2 0 0 0 13 21.73L20 17.73A2 2 0 0 0 21 16Z"
      stroke={color}
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <Path d="M3.27 6.96L12 12.01L20.73 6.96" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M12 22.08V12" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Pencil / Edit SVG Icon
 */
export const PencilIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#FFFFFF',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M11 4H4A2 2 0 0 0 2 6V20A2 2 0 0 0 4 22H18A2 2 0 0 0 20 20V13"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M18.5 2.5A2.121 2.121 0 0 1 21.5 5.5L12 15L8 16L9 12L18.5 2.5Z"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Native Briefcase / Company Details SVG Icon
 */
export const BriefcaseIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#CA1C24',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M20 7H4A2 2 0 0 0 2 9V19A2 2 0 0 0 4 21H20A2 2 0 0 0 22 19V9A2 2 0 0 0 20 7Z"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M16 21V5A2 2 0 0 0 14 3H10A2 2 0 0 0 8 5V21" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Folder Upload SVG Icon
 */
export const FolderUploadIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#697386',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M22 19A2 2 0 0 1 20 21H4A2 2 0 0 1 2 19V5A2 2 0 0 1 4 3H9L11 6H20A2 2 0 0 1 22 8V19Z"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M12 11V17M12 11L9 14M12 11L15 14" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Document / File SVG Icon
 */
export const DocumentIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#2C3137',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M14 2H6C4.89543 2 4 2.89543 4 4V20C4 21.1046 4.89543 22 6 22H18C19.1046 22 20 21.1046 20 20V8L14 2Z"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M14 2V8H20" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M16 13H8" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M16 17H8" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M10 9H8" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Home SVG Icon
 */
export const HomeIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 20,
  height = 20,
  color = '#FFFFFF',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M3 9L12 2L21 9V20A1 1 0 0 1 20 21H4A1 1 0 0 1 3 20V9Z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M9 22V12H15V22" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Loads (Shopping Bag / Box) SVG Icon
 */
export const LoadsIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 20,
  height = 20,
  color = '#697386',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M6 2L3 6V20A2 2 0 0 0 5 22H19A2 2 0 0 0 21 20V6L18 2H6Z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M3 6H21" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M16 10A4 4 0 0 1 8 10" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Payments (Bank Columns) SVG Icon
 */
export const PaymentsIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 20,
  height = 20,
  color = '#697386',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M3 21H21M3 10H21M5 6L12 3L19 6M6 10V17M10 10V17M14 10V17M18 10V17" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Chats (Message Bubble) SVG Icon
 */
export const ChatsIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 20,
  height = 20,
  color = '#697386',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M21 11.5A8.38 8.38 0 0 1 19.5 16 8.5 8.5 0 0 1 12 20a8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.2A8.38 8.38 0 0 1 4 12a8.5 8.5 0 0 1 4.7-7.6A8.38 8.38 0 0 1 12 3.5a8.5 8.5 0 0 1 9 8z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Map Pin SVG Icon
 */
export const PinIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#EF4444',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="12" cy="10" r="3" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Navigation Origin / Send Arrow SVG Icon
 */
export const NavigationOriginIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 14,
  height = 14,
  color = '#DC2626',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Native Small Up Arrow SVG Icon
 */
export const UpArrowIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 12,
  height = 12,
  color = '#15803D',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M12 19V5M5 12l7-7 7 7" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Small Down Arrow SVG Icon
 */
export const DownArrowIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 12,
  height = 12,
  color = '#DC2626',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M12 5v14M19 12l-7 7-7-7" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Clock SVG Icon
 */
export const ClockIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 14,
  height = 14,
  color = '#D97706',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M12 7v5l3 3" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Receipt Dollar SVG Icon (used by DriverExpenseModal)
 */
export const ReceiptDollarIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 20,
  height = 20,
  color = '#DC2626',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M4 2H20V22L17 20L14 22L12 20L10 22L7 20L4 22V2Z"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M12 7V9M12 15V17M9 10.5C9 9.12 10.34 8 12 8C13.66 8 15 9.12 15 10.5C15 11.88 13.66 13 12 13C10.34 13 9 14.12 9 15.5C9 16.88 10.34 18 12 18C13.66 18 15 16.88 15 15.5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Layers SVG Icon (used by DriverExpenseModal trip count)
 */
export const LayersIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#475569',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2L2 7L12 12L22 7L12 2Z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M2 17L12 22L22 17" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M2 12L12 17L22 12" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Download SVG Icon (used by DriverExpenseModal Excel export)
 */
export const DownloadIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#16A34A',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M21 15V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V15" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M7 10L12 15L17 10" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M12 15V3" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Swap Horizontal SVG Icon (used by DriverExpenseModal route display)
 */
export const SwapHorizontalIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 14,
  height = 14,
  color = '#94A3B8',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M7 16H3L3 20M17 8H21V4M3 16C3 12.686 5.686 10 9 10H21M3 8C3 8 5 8 9 8C13 8 15 10.686 15 14V20" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * SVG Helper
 * Target Path: src/helpers/svgs.tsx
 *
 * Centralized SVG & Asset registry for Shipper App components.
 */
export const Svgs = {
  Slide1: require('../assets/images/onboarding/slide1.png'),
  logo: require('../assets/images/onboarding/fleetronix_logo.png'),
  success: require('../assets/images/onboarding/Success.png'),
  rightArrow: RightArrowIcon,
  truck: TruckIcon,
  shipper: ShipperIcon,
  checkCircle: CheckCircleIcon,
  goDriver: GoDriverIcon,
  redCross: RedCrossIcon,
  greenCheck: GreenCheckIcon,
  cloudCheck: CloudCheckIcon,
  camera: CameraIcon,
  gallery: GalleryIcon,
  documentIcon: DocumentIcon,
  eye: EyeIcon,
  eyeOff: EyeOffIcon,
  checkmarkSmall: CheckmarkSmallIcon,
  tick: TickIcon,
  menu: MenuIcon,
  bell: BellIcon,
  search: SearchIcon,
  user: UserIcon,
  weight: WeightIcon,
  material: MaterialIcon,
  pencil: PencilIcon,
  briefcase: BriefcaseIcon,
  folderUpload: FolderUploadIcon,
  logoShipper: require('../assets/images/svg/logoShipper.svg'),
  logoTransporter: require('../assets/images/svg/logoTranspoter.svg'),
} as const;

interface SvgImageProps {
  source: any;
  width?: number | string;
  height?: number | string;
  color?: string;
  style?: StyleProp<ImageStyle>;
}

/**
 * Universal SVG Render Component
 * Permanently handles function components, Metro module objects ({ default: Component }),
 * direct SVG components, and static image assets cleanly across iOS & Android.
 */
export const SvgImage: React.FC<SvgImageProps> = ({ source, width = '100%', height = '100%', color, style }) => {
  if (!source) return null;

  let TargetComponent: any = null;

  if (typeof source === 'function') {
    TargetComponent = source;
  } else if (typeof source === 'object' && source !== null) {
    if (typeof source.default === 'function') {
      TargetComponent = source.default;
    } else if (typeof source.default === 'object' && source.default !== null) {
      TargetComponent = source.default.default || source.default;
    } else if (typeof source.render === 'function') {
      TargetComponent = source;
    }
  }

  if (TargetComponent) {
    const Component = TargetComponent;
    const extraProps: any = {};
    if (color) {
      extraProps.color = color;
      extraProps.fill = color;
    }
    return <Component width={width} height={height} {...extraProps} style={style} />;
  }

  return <Image source={source} style={[{ width: width as any, height: height as any }, style]} resizeMode="contain" />;
};

export type SvgsType = typeof Svgs;

/**
 * Native Calendar SVG Icon
 */
export const CalendarIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#475569',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M19 4H5C3.89543 4 3 4.89543 3 6V20C3 21.1046 3.89543 22 5 22H19C20.1046 22 21 21.1046 21 20V6C21 4.89543 20.1046 4 19 4Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M16 2V6M8 2V6M3 10H21" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Filter / Sliders SVG Icon
 */
export const FilterSlidersIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#0F172A',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path d="M4 21V14M4 10V3M12 21V12M12 8V3M20 21V16M20 12V3M1 14H7M9 8H15M17 16H23" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Chat Bubble SVG Icon
 */
export const ChatBubbleIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#DC2626',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M21 11.5C21.0034 12.8199 20.6951 14.1219 20.1 15.3C19.3944 16.7118 18.3098 17.8992 16.9674 18.7293C15.6251 19.5594 14.0782 19.9994 12.5 20C11.1801 20.0035 9.87812 19.6951 8.7 19.1L3 21L4.9 15.3C4.30493 14.1219 3.99656 12.8199 4 11.5C4.00061 9.92179 4.44061 8.37488 5.27072 7.03258C6.10083 5.69028 7.28825 4.6056 8.7 3.90003C9.87812 3.30496 11.1801 2.99659 12.5 3.00003H13C15.0843 3.11502 17.053 3.99479 18.5291 5.47089C20.0052 6.94699 20.885 8.91568 21 11V11.5Z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Native Leaf / Plant SVG Icon
 */
export const LeafIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#16A34A',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Box / Package SVG Icon
 */
export const BoxPackageIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#16A34A',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M16.5 9.4 7.55 4.24M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path d="M3.27 6.96 12 12.01l8.73-5.05M12 22.08V12" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Clear Circle SVG Icon
 */
export const ClearCircleIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#94A3B8',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" fill={color} />
    <Path d="M15 9L9 15M9 9L15 15" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

/**
 * Native Paperclip / Attachment SVG Icon
 */
export const PaperclipIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 20,
  height = 20,
  color = '#64748B',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Native Back Arrow (<) SVG Icon
 */
export const BackArrowIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 20,
  height = 20,
  color = '#0F172A',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15 18l-6-6 6-6"
      stroke={color}
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Native Star SVG Icon
 */
export const StarIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#F59E0B',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </Svg>
);

export const PhoneIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#0F172A',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const PdfIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 24,
  height = 24,
  color = '#DC2626',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M14 2v6h6M10 12H8v6M8 15h2M14 12h-2v6M14 15h1.5"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);


/**
 * Native Chevron Down SVG Icon
 */
export const ChevronDownIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#15803D',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M6 9l6 6 6-6"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const SendIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#FFFFFF',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M22 2L11 13"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M22 2L15 22L11 13L2 9L22 2Z"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      fill={color}
    />
  </Svg>
);

export const EnvelopeIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#FFFFFF',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const MessageBotIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#FFFFFF',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="10" width="18" height="11" rx="2" stroke={color} strokeWidth={2} />
    <Circle cx="12" cy="4" r="2" stroke={color} strokeWidth={2} />
    <Path d="M12 6v4M8 15h.01M16 15h.01M9 18h6" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const FunnelFilterIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#334155',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const SortArrowsIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#334155',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M7 16V4m0 0L3 8m4-4l4 4m6 4v12m0 0l4-4m-4 4l-4-4"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const WarningTriangleIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#DC2626',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4m0 4h.01"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const CompassTrackingIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#334155',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={2} />
    <Polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" stroke={color} strokeWidth={1.8} />
  </Svg>
);

export const PlanHandoverIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#334155',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const DriverBadgeIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#64748B',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="4" width="18" height="16" rx="2" stroke={color} strokeWidth={2} />
    <Circle cx="9" cy="10" r="2" stroke={color} strokeWidth={2} />
    <Path d="M15 8h2m-2 4h2M6 16c0-1.5 1.5-2 3-2s3 .5 3 2m3 0h2" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);

export const BuildingShipperIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#64748B',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 21h18M5 21V5a2 2 0 012-2h10a2 2 0 012 2v16M9 9h1m4 0h1m-6 4h1m4 0h1m-6 4h1m4 0h1"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
    />
  </Svg>
);

/**
 * Bottom Tab Asset Icons from src/assets/bottomTab
 */
export const TabHomeIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 20,
  height = 20,
  color = '#B0B8C1',
}) => (
  <Svg width={width} height={height} viewBox="5 2.5 16.5 16.5" fill="none">
    <Path
      d="M8.06385 16.7479H10.6337V12.2951C10.6337 12.0662 10.7149 11.8705 10.8773 11.708C11.0398 11.5456 11.2355 11.4643 11.4644 11.4643H15.1197C15.3487 11.4643 15.5443 11.5456 15.7068 11.708C15.8693 11.8705 15.9505 12.0662 15.9505 12.2951V16.7479H18.5203V8.88345L13.2921 4.96229L8.06385 8.88345V16.7479ZM6.40234 16.7479V8.88345C6.40234 8.61761 6.45957 8.36839 6.57403 8.13578C6.68849 7.90316 6.8528 7.70932 7.06695 7.55425L12.2952 3.63308C12.5905 3.41155 12.9228 3.30078 13.2921 3.30078C13.6613 3.30078 13.9936 3.41155 14.289 3.63308L19.5172 7.55425C19.7313 7.70932 19.8956 7.90316 20.0101 8.13578C20.1246 8.36839 20.1818 8.61761 20.1818 8.88345V16.7479C20.1818 17.2049 20.0191 17.596 19.6938 17.9214C19.3684 18.2468 18.9772 18.4094 18.5203 18.4094H15.1197C14.8908 18.4094 14.6951 18.3282 14.5327 18.1658C14.3702 18.0033 14.289 17.8076 14.289 17.5787V13.1258H12.2952V17.5787C12.2952 17.8076 12.2139 18.0033 12.0515 18.1658C11.889 18.3282 11.6933 18.4094 11.4644 18.4094H8.06385C7.6069 18.4094 7.21575 18.2468 6.89038 17.9214C6.56502 17.596 6.40234 17.2049 6.40234 16.7479Z"
      fill={color}
    />
  </Svg>
);

export const TabLoadsIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 20,
  height = 20,
  color = '#B0B8C1',
}) => (
  <Svg width={width} height={height} viewBox="6 2 15.5 15.5" fill="none">
    <Path
      d="M8.81244 15.4845H18.6818L17.504 7.26002H9.99027L8.81244 15.4845ZM13.7463 5.73697C13.9905 5.73697 14.1956 5.65432 14.3614 5.48901C14.5273 5.32385 14.6102 5.11908 14.6102 4.87472C14.6102 4.63049 14.5275 4.42545 14.3622 4.25961C14.1971 4.09377 13.9923 4.01084 13.7479 4.01084C13.5037 4.01084 13.2987 4.09349 13.1328 4.2588C12.967 4.42396 12.8841 4.62873 12.8841 4.87309C12.8841 5.11732 12.9667 5.32236 13.132 5.4882C13.2972 5.65405 13.502 5.73697 13.7463 5.73697ZM15.9708 5.73697H17.504C17.8855 5.73697 18.2161 5.8622 18.4958 6.11265C18.7755 6.36311 18.9458 6.67449 19.0067 7.04679L20.1846 15.2713C20.2522 15.7291 20.136 16.133 19.8359 16.4828C19.5357 16.8326 19.151 17.0075 18.6818 17.0075H8.81244C8.34321 17.0075 7.95852 16.8326 7.65838 16.4828C7.35824 16.133 7.24201 15.7291 7.3097 15.2713L8.48753 7.04679C8.54845 6.67449 8.71876 6.36311 8.99846 6.11265C9.27816 5.8622 9.60876 5.73697 9.99027 5.73697H11.5235C11.4693 5.59482 11.4287 5.45517 11.4016 5.31803C11.3746 5.18075 11.361 5.03271 11.361 4.87391C11.361 4.21107 11.5931 3.64768 12.0572 3.18373C12.5212 2.71977 13.0848 2.48779 13.7477 2.48779C14.4107 2.48779 14.974 2.71977 15.4377 3.18373C15.9014 3.64768 16.1332 4.21107 16.1332 4.87391C16.1332 5.03271 16.1197 5.18075 16.0926 5.31803C16.0656 5.45517 16.0249 5.59482 15.9708 5.73697Z"
      fill={color}
    />
  </Svg>
);

export const TabShipmentIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 24,
  height = 18,
  color = '#B0B8C1',
}) => (
  <Svg width={width} height={height} viewBox="13 3.5 20 14.5" fill="none">
    <Path
      d="M16.9137 16.7259C16.4116 16.209 16.1679 15.5813 16.1827 14.8428H15.0196C14.7907 14.8428 14.595 14.7616 14.4326 14.5992C14.2701 14.4367 14.1889 14.241 14.1889 14.0121C14.1889 13.7832 14.2701 13.5875 14.4326 13.425C14.595 13.2626 14.7907 13.1813 15.0196 13.1813H16.8251C17.0688 12.9007 17.3587 12.6829 17.6947 12.5278C18.0307 12.3727 18.3906 12.2952 18.7746 12.2952C19.1586 12.2952 19.5205 12.3727 19.8602 12.5278C20.1998 12.6829 20.4915 12.9007 20.7352 13.1813H24.3573L26.1739 5.42762H17.4676C17.2387 5.42762 17.043 5.34639 16.8805 5.18394C16.7181 5.02148 16.6368 4.82579 16.6368 4.59687C16.6368 4.36795 16.7181 4.17226 16.8805 4.0098C17.043 3.84734 17.2387 3.76611 17.4676 3.76611H27.2151C27.4883 3.76611 27.708 3.86765 27.8742 4.07072C28.0403 4.2738 28.0902 4.50825 28.0237 4.7741L27.4699 7.14452H29.2754C29.5412 7.14452 29.7905 7.20175 30.0231 7.31621C30.2557 7.43067 30.4495 7.59497 30.6046 7.80912L32.2883 10.0466C32.4359 10.2386 32.5338 10.4509 32.5818 10.6835C32.6298 10.9161 32.6316 11.1469 32.5873 11.3758L32.0224 14.1782C31.9855 14.3702 31.8913 14.529 31.74 14.6545C31.5886 14.7801 31.4132 14.8428 31.2138 14.8428H30.3498C30.3646 15.5813 30.1191 16.209 29.6132 16.7259C29.1074 17.2428 28.4852 17.5013 27.7468 17.5013C27.0083 17.5013 26.388 17.2428 25.8859 16.7259C25.3838 16.209 25.1401 15.5813 25.1548 14.8428H21.3777C21.3924 15.5813 21.1469 16.209 20.6411 16.7259C20.1352 17.2428 19.5131 17.5013 18.7746 17.5013C18.0362 17.5013 17.4159 17.2428 16.9137 16.7259ZM26.484 11.4091H30.8815L30.948 11.0435L29.2643 8.80603H27.0933L26.484 11.4091ZM24.4238 12.9155L24.5622 12.3174C24.6545 11.9186 24.7672 11.4349 24.9001 10.8663C24.9444 10.6669 24.9905 10.4786 25.0385 10.3014C25.0865 10.1242 25.1253 9.95431 25.1548 9.79186L25.2933 9.19371C25.3856 8.79495 25.4982 8.31127 25.6311 7.74266C25.7641 7.17405 25.8767 6.69037 25.969 6.29161L26.1074 5.69346L26.1739 5.42762L24.3573 13.1813L24.4238 12.9155ZM14.1335 11.6971C13.9046 11.6971 13.7089 11.6158 13.5464 11.4534C13.384 11.2909 13.3027 11.0952 13.3027 10.8663C13.3027 10.6374 13.384 10.4417 13.5464 10.2792C13.7089 10.1168 13.9046 10.0355 14.1335 10.0355H17.0577C17.2867 10.0355 17.4824 10.1168 17.6448 10.2792C17.8073 10.4417 17.8885 10.6374 17.8885 10.8663C17.8885 11.0952 17.8073 11.2909 17.6448 11.4534C17.4824 11.6158 17.2867 11.6971 17.0577 11.6971H14.1335ZM15.8947 8.57342C15.6658 8.57342 15.4701 8.49219 15.3076 8.32973C15.1452 8.16727 15.0639 7.97158 15.0639 7.74266C15.0639 7.51374 15.1452 7.31805 15.3076 7.15559C15.4701 6.99313 15.6658 6.91191 15.8947 6.91191H19.7051C19.934 6.91191 20.1297 6.99313 20.2922 7.15559C20.4546 7.31805 20.5358 7.51374 20.5358 7.74266C20.5358 7.97158 20.4546 8.16727 20.2922 8.32973C20.1297 8.49219 19.934 8.57342 19.7051 8.57342H15.8947ZM18.7746 15.8398C19.0405 15.8398 19.2639 15.7493 19.4448 15.5684C19.6257 15.3875 19.7162 15.1641 19.7162 14.8982C19.7162 14.6324 19.6257 14.409 19.4448 14.2281C19.2639 14.0472 19.0405 13.9567 18.7746 13.9567C18.5088 13.9567 18.2854 14.0472 18.1045 14.2281C17.9236 14.409 17.8331 14.6324 17.8331 14.8982C17.8331 15.1641 17.9236 15.3875 18.1045 15.5684C18.2854 15.7493 18.5088 15.8398 18.7746 15.8398ZM27.7468 15.8398C28.0126 15.8398 28.236 15.7493 28.4169 15.5684C28.5979 15.3875 28.6883 15.1641 28.6883 14.8982C28.6883 14.6324 28.5979 14.409 28.4169 14.2281C28.236 14.0472 28.0126 13.9567 27.7468 13.9567C27.481 13.9567 27.2576 14.0472 27.0767 14.2281C26.8957 14.409 26.8053 14.6324 26.8053 14.8982C26.8053 15.1641 26.8957 15.3875 27.0767 15.5684C27.2576 15.7493 27.481 15.8398 27.7468 15.8398Z"
      fill={color}
    />
  </Svg>
);

export const TabPaymentIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 20,
  height = 20,
  color = '#B0B8C1',
}) => (
  <Svg width={width} height={height} viewBox="13.5 1 16 15.5" fill="none">
    <Path
      d="M16.4768 12.455V8.3455C16.4768 8.1452 16.5479 7.97397 16.69 7.83182C16.8322 7.68966 17.0034 7.61859 17.2037 7.61859C17.404 7.61859 17.5752 7.68966 17.7174 7.83182C17.8595 7.97397 17.9306 8.1452 17.9306 8.3455V12.455C17.9306 12.6553 17.8595 12.8265 17.7174 12.9687C17.5752 13.1108 17.404 13.1819 17.2037 13.1819C17.0034 13.1819 16.8322 13.1108 16.69 12.9687C16.5479 12.8265 16.4768 12.6553 16.4768 12.455ZM20.9933 12.455V8.3455C20.9933 8.1452 21.0644 7.97397 21.2066 7.83182C21.3487 7.68966 21.5199 7.61859 21.7202 7.61859C21.9206 7.61859 22.0918 7.68966 22.2339 7.83182C22.3761 7.97397 22.4472 8.1452 22.4472 8.3455V12.455C22.4472 12.6553 22.3761 12.8265 22.2339 12.9687C22.0918 13.1108 21.9206 13.1819 21.7202 13.1819C21.5199 13.1819 21.3487 13.1108 21.2066 12.9687C21.0644 12.8265 20.9933 12.6553 20.9933 12.455ZM14.9164 16.0895C14.7161 16.0895 14.5448 16.0184 14.4027 15.8763C14.2605 15.7341 14.1895 15.5629 14.1895 15.3626C14.1895 15.1623 14.2605 14.9911 14.4027 14.8489C14.5448 14.7068 14.7161 14.6357 14.9164 14.6357H28.5047C28.7051 14.6357 28.8763 14.7068 29.0184 14.8489C29.1606 14.9911 29.2317 15.1623 29.2317 15.3626C29.2317 15.5629 29.1606 15.7341 29.0184 15.8763C28.8763 16.0184 28.7051 16.0895 28.5047 16.0895H14.9164ZM25.4905 12.455V8.3455C25.4905 8.1452 25.5616 7.97397 25.7037 7.83182C25.8459 7.68966 26.0171 7.61859 26.2174 7.61859C26.4177 7.61859 26.5889 7.68966 26.7311 7.83182C26.8732 7.97397 26.9443 8.1452 26.9443 8.3455V12.455C26.9443 12.6553 26.8732 12.8265 26.7311 12.9687C26.5889 13.1108 26.4177 13.1819 26.2174 13.1819C26.0171 13.1819 25.8459 13.1108 25.7037 12.9687C25.5616 12.8265 25.4905 12.6553 25.4905 12.455ZM28.5144 6.16477H14.8291C14.6482 6.16477 14.4964 6.10338 14.3736 5.98062C14.2508 5.85785 14.1895 5.70601 14.1895 5.52509V5.12771C14.1895 4.99848 14.2218 4.88541 14.2864 4.78848C14.351 4.69156 14.4382 4.61403 14.5481 4.55587L21.0612 1.309C21.2679 1.20562 21.4844 1.15393 21.7106 1.15393C21.9367 1.15393 22.1532 1.20562 22.3599 1.309L28.8343 4.53649C28.9635 4.6011 29.062 4.68995 29.1299 4.80302C29.1977 4.9161 29.2317 5.04048 29.2317 5.17617V5.44755C29.2317 5.64785 29.1622 5.81747 29.0233 5.95639C28.8844 6.09531 28.7147 6.16477 28.5144 6.16477ZM17.446 4.71095H25.9751L21.7106 2.61744L17.446 4.71095Z"
      fill={color}
    />
  </Svg>
);

export const TabChatsIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 20,
  height = 20,
  color = '#B0B8C1',
}) => (
  <Svg width={width} height={height} viewBox="5.5 6.5 19 15" fill="none">
    <Path
      d="M21.75 7H8.25C7.61719 7.02431 7.08984 7.25521 6.66797 7.69271C6.24609 8.13021 6.02344 8.67708 6 9.33333V18.6667C6.02344 19.3229 6.24609 19.8698 6.66797 20.3073C7.08984 20.7448 7.61719 20.9757 8.25 21H21.75C22.3828 20.9757 22.9102 20.7448 23.332 20.3073C23.7539 19.8698 23.9766 19.3229 24 18.6667V9.33333C23.9766 8.67708 23.7539 8.13021 23.332 7.69271C22.9102 7.25521 22.3828 7.02431 21.75 7ZM8.25 8.75H21.75C22.1016 8.77431 22.2891 8.96875 22.3125 9.33333V10.1354L16.4414 15.1667C16.0195 15.5312 15.5391 15.7135 15 15.7135C14.4609 15.7135 13.9805 15.5312 13.5586 15.1667L7.6875 10.1354V9.33333C7.71094 8.96875 7.89844 8.77431 8.25 8.75ZM21.75 19.25H8.25C7.89844 19.2257 7.71094 19.0312 7.6875 18.6667V12.4323L12.4688 16.5521C13.2188 17.184 14.0625 17.5 15 17.5C15.9375 17.5 16.7812 17.184 17.5312 16.5521L22.3125 12.4323V18.6667C22.2891 19.0312 22.1016 19.2257 21.75 19.25Z"
      fill={color}
    />
  </Svg>
);

export const StorefrontIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 12,
  height = 12,
  color = '#FFFFFF',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 9l1-5h16l1 5M3 9v2a3 3 0 006 0V9M9 9v2a3 3 0 006 0V9M15 9v2a3 3 0 006 0V9M4 14v7h16v-7M9 21v-5h6v5"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const GlobeIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 16,
  height = 16,
  color = '#DC2626',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={2} />
    <Path
      d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Pulse / Dashboard Activity SVG Icon
 */
export const PulseActivityIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#64748B',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 12h4l3-8 4 16 3-8h4"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Stacked Coins / Database SVG Icon for My Account
 */
export const CoinsStackIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#64748B',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2C6.48 2 2 3.34 2 5v14c0 1.66 4.48 3 10 3s10-1.34 10-3V5c0-1.66-4.48-3-10-3z"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M2 12c0 1.66 4.48 3 10 3s10-1.34 10-3M2 7c0 1.66 4.48 3 10 3s10-1.34 10-3"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Crossed Arrows Exchange Icon for Load Request
 */
export const CrossedArrowsIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#64748B',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Verified Badge / Checkmark SVG Icon for Drawer Items
 */
export const VerifiedBadgeIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#64748B',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M12 2l2.4 2.4 3.4-.4 1.4 3.1 3.1 1.4-.4 3.4 2.4 2.4-2.4 2.4.4 3.4-3.1 1.4-1.4 3.1-3.4-.4L12 22l-2.4-2.4-3.4.4-1.4-3.1-3.1-1.4.4-3.4L-0.3 12l2.4-2.4-.4-3.4 3.1-1.4 1.4-3.1 3.4.4L12 2z"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M9 12l2 2 4-4"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Simple Checkmark Circle Icon for Driver Request
 */
export const CheckCircleOutlineIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#64748B',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth={2} />
    <Path
      d="M8.5 12.5l2.5 2.5 5-5"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Directional Arrow / Pointer Icon for Origin Pin
 */
export const NavigationPointerIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 14,
  height = 14,
  color = '#0F172A',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Path
      d="M3 3l7 18 3-7 7-3L3 3z"
      fill={color}
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/**
 * Layout / Sidebar Toggle Icon for Breadcrumb
 */
export const SidebarLayoutIcon: React.FC<{ width?: number | string; height?: number | string; color?: string }> = ({
  width = 18,
  height = 18,
  color = '#1E293B',
}) => (
  <Svg width={width} height={height} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="3" width="18" height="18" rx="2" stroke={color} strokeWidth={2} />
    <Path d="M9 3v18" stroke={color} strokeWidth={2} />
  </Svg>
);

export default Svgs;




