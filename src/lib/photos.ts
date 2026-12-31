import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

const LONGEST_SIDE = 1600;

/**
 * Lets the person choose photos, then draws each one again at a smaller size.
 * This saves mobile data, and it removes the GPS position that phones store in photos,
 * which would give away the address of the home.
 */
export async function pickPhotos(limit: number) {
  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
  });
  const photos: string[] = [];
  // One at a time, because several full-size photos can fill the memory of a small phone.
  // Android can ignore the limit, so it is applied again here.
  for (const { uri, width, height } of picked.assets?.slice(0, limit) ?? []) {
    const context = ImageManipulator.manipulate(uri);
    if (Math.max(width, height) > LONGEST_SIDE) {
      context.resize(width > height ? { width: LONGEST_SIDE } : { height: LONGEST_SIDE });
    }
    const image = await context.renderAsync();
    photos.push((await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.75 })).uri);
  }
  return photos;
}
