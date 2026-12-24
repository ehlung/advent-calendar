// 패키지에 든 타입 정의는 저수준 함수만 다루고 이 진입 파일과 HeifDecoder는 다루지 않는다.
// 쓰는 모양은 src/lib/heic.ts에 적는다.
declare module 'libheif-js/libheif-wasm/libheif-bundle.mjs' {
  const factory: (options?: object) => unknown;
  export default factory;
}
