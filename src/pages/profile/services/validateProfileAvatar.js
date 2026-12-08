const imageTypes = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

function imageDimensions(file) {
  const url = URL.createObjectURL(file);
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Invalid image"));
    };
    image.src = url;
  });
}

export async function validateProfileAvatar(file, dimensions = imageDimensions) {
  if (!imageTypes.has(file.type)) return "اختر صورة بصيغة JPG أو PNG أو WebP.";
  if (!file.size || file.size > 1024 * 1024) return "اختر صورة بحجم لا يتجاوز 1 MB.";

  try {
    const { width, height } = await dimensions(file);
    if (!width || !height || width > 4096 || height > 4096) {
      return "يجب ألا تتجاوز أبعاد الصورة 4096 × 4096 بكسل.";
    }
  } catch {
    return "تعذّرت قراءة الصورة. اختر صورة أخرى.";
  }
  return null;
}
