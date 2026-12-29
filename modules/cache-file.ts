// A file written into the app's own storage on the phone, where the share
// screen and a Mail letter can pick it up. Export writes the backup file
// here, and the sending of the App's log writes its file here.

import { File, Paths } from 'expo-file-system';

/** Write `text` as a file of this name, in place of an earlier one of the same name. */
export async function writeCacheFile(fileName: string, text: string): Promise<File> {
    const file = new File(Paths.cache, fileName);
    if (file.exists) file.delete();
    file.create();
    await file.write(text);
    return file;
}
