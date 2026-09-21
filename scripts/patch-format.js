const fs = require('fs');
const path = require('path');
const glob = require('child_process');

function patchFile(filePath) {
  if (fs.existsSync(filePath)) {
    try {
      let content = fs.readFileSync(filePath, 'utf8');
      if (content.includes('std::format')) {
        content = content.replace(
          'return std::format("{}%", dimension.value);',
          'return std::to_string(dimension.value) + "%";'
        );
        content = content.replace(
          'std::string(std::format("{}%", dimension.value))',
          'std::to_string(dimension.value) + "%"'
        );
        content = content.replace(
          'std::format("{}%", dimension.value)',
          'std::to_string(dimension.value) + "%"'
        );
        fs.writeFileSync(filePath, content, 'utf8');
        console.log('[patch-format] Patched:', filePath);
      }
    } catch (e) {
      console.error('[patch-format] Error patching:', filePath, e.message);
    }
  }
}

const targetFile = path.join(
  __dirname,
  '../node_modules/react-native/ReactCommon/react/renderer/core/graphicsConversions.h'
);

patchFile(targetFile);
