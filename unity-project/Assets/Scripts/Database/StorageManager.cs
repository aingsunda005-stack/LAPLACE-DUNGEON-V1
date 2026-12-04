using System;
using System.Threading.Tasks;
using Firebase.Storage;
using Laplace.Game.Utilities;

namespace Laplace.Game.Database
{
    /// <summary>
    /// Uploads validated avatar image bytes to Firebase Storage under avatars/{uid}/
    /// and returns the HTTPS download URL.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class StorageManager : PersistentSingleton<StorageManager>
    {
        public const int MaxAvatarBytes = 2 * 1024 * 1024; // 2 MB

        public async Task<string> UploadAvatarAsync(string uid, byte[] imageBytes, string mimeType, string extension)
        {
            if (!await FirebaseManager.Instance.EnsureInitializedAsync())
            {
                throw new InvalidOperationException(FirebaseManager.Instance.LastErrorMessage);
            }

            if (string.IsNullOrEmpty(uid))
            {
                throw new ArgumentException("UID tidak valid untuk upload avatar.");
            }

            if (imageBytes == null || imageBytes.Length == 0)
            {
                throw new ArgumentException("File gambar kosong.");
            }

            if (imageBytes.Length > MaxAvatarBytes)
            {
                throw new ArgumentException("Ukuran avatar melebihi batas maksimal 2 MB.");
            }

            string cleanExt = extension.TrimStart('.').ToLowerInvariant();
            if (cleanExt != "png" && cleanExt != "jpg" && cleanExt != "jpeg" && cleanExt != "webp")
            {
                throw new ArgumentException("Format avatar harus PNG, JPG, atau WEBP.");
            }

            string fileName = $"avatar_{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}.{cleanExt}";
            StorageReference avatarRef = FirebaseManager.Instance.Storage
                .GetReference($"avatars/{uid}/{fileName}");

            var metadata = new MetadataChange
            {
                ContentType = mimeType
            };

            await avatarRef.PutBytesAsync(imageBytes, metadata);
            Uri downloadUri = await avatarRef.GetDownloadUrlAsync();
            return downloadUri.ToString();
        }
    }
}
