using System;
using System.Collections;
using System.IO;
using System.Threading.Tasks;
using Laplace.Game.Account;
using Laplace.Game.Database;
using Laplace.Game.Utilities;
using UnityEngine;
using UnityEngine.Networking;

namespace Laplace.Game.Profile
{
    /// <summary>
    /// Handles preset avatars, Android gallery image validation & preview,
    /// Firebase Storage upload, and HTTPS Texture2D download with fallback sprite support.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class AvatarManager : PersistentSingleton<AvatarManager>
    {
        public Texture2D PendingPreviewTexture { get; private set; }
        public byte[] PendingUploadBytes { get; private set; }
        public string PendingMimeType { get; private set; }
        public string PendingExtension { get; private set; }

        public bool ValidateAndStageLocalImage(string filePath, out string errorMessage)
        {
            errorMessage = string.Empty;

            if (string.IsNullOrEmpty(filePath) || !File.Exists(filePath))
            {
                errorMessage = "File gambar tidak ditemukan.";
                return false;
            }

            string ext = Path.GetExtension(filePath).ToLowerInvariant();
            string mime = ext switch
            {
                ".png" => "image/png",
                ".jpg" => "image/jpeg",
                ".jpeg" => "image/jpeg",
                ".webp" => "image/webp",
                _ => string.Empty
            };

            if (string.IsNullOrEmpty(mime))
            {
                errorMessage = "Format gambar harus PNG, JPG, atau WEBP.";
                return false;
            }

            byte[] bytes = File.ReadAllBytes(filePath);
            return ValidateAndStageImageBytes(bytes, mime, ext, out errorMessage);
        }

        public bool ValidateAndStageImageBytes(byte[] bytes, string mimeType, string extension, out string errorMessage)
        {
            errorMessage = string.Empty;

            if (bytes == null || bytes.Length == 0)
            {
                errorMessage = "File gambar kosong.";
                return false;
            }

            if (bytes.Length > StorageManager.MaxAvatarBytes)
            {
                errorMessage = "Ukuran gambar maksimal adalah 2 MB.";
                return false;
            }

            Texture2D preview = new Texture2D(2, 2, TextureFormat.RGBA32, false);
            if (!preview.LoadImage(bytes))
            {
                Destroy(preview);
                errorMessage = "File gambar tidak dapat dibaca atau rusak.";
                return false;
            }

            ClearPendingPreview();
            PendingPreviewTexture = preview;
            PendingUploadBytes = bytes;
            PendingMimeType = mimeType;
            PendingExtension = extension;
            return true;
        }

        public void ClearPendingPreview()
        {
            if (PendingPreviewTexture != null)
            {
                Destroy(PendingPreviewTexture);
                PendingPreviewTexture = null;
            }

            PendingUploadBytes = null;
            PendingMimeType = null;
            PendingExtension = null;
        }

        public async Task<(bool success, string message)> SavePendingAvatarAsync()
        {
            if (!AuthManager.Instance.IsSignedIn)
            {
                return (false, "Anda harus login terlebih dahulu.");
            }

            if (!AuthManager.Instance.IsEmailVerified)
            {
                return (false, "Verifikasi email Anda sebelum mengganti Avatar.");
            }

            if (PendingUploadBytes == null)
            {
                return (false, "Pilih gambar avatar terlebih dahulu.");
            }

            try
            {
                string uid = AuthManager.Instance.CurrentUser.UserId;
                string url = await StorageManager.Instance.UploadAvatarAsync(
                    uid,
                    PendingUploadBytes,
                    PendingMimeType,
                    PendingExtension
                );

                await FirestoreManager.Instance.UpdateAvatarAsync(uid, url, "custom");
                await ProfileManager.Instance.LoadProfileAsync(uid);
                ClearPendingPreview();

                return (true, "Avatar berhasil disimpan ke Cloud Storage.");
            }
            catch (Exception ex)
            {
                return (false, $"Gagal mengunggah avatar: {ex.Message}");
            }
        }

        public async Task<(bool success, string message)> SelectPresetAvatarAsync(string presetId)
        {
            if (!AuthManager.Instance.IsSignedIn)
            {
                return (false, "Anda harus login terlebih dahulu.");
            }

            if (!AuthManager.Instance.IsEmailVerified)
            {
                return (false, "Verifikasi email Anda sebelum mengganti Avatar.");
            }

            try
            {
                string uid = AuthManager.Instance.CurrentUser.UserId;
                await FirestoreManager.Instance.UpdateAvatarAsync(uid, string.Empty, presetId);
                await ProfileManager.Instance.LoadProfileAsync(uid);
                return (true, "Avatar preset berhasil diterapkan.");
            }
            catch (Exception ex)
            {
                return (false, $"Gagal menyimpan preset avatar: {ex.Message}");
            }
        }

        public IEnumerator LoadAvatarSpriteCoroutine(string avatarUrl, Sprite fallbackSprite, Action<Sprite> onLoaded)
        {
            if (string.IsNullOrEmpty(avatarUrl) || !avatarUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
            {
                onLoaded?.Invoke(fallbackSprite);
                yield break;
            }

            using UnityWebRequest request = UnityWebRequestTexture.GetTexture(avatarUrl);
            request.timeout = 10;
            yield return request.SendWebRequest();

            if (request.result != UnityWebRequest.Result.Success)
            {
                onLoaded?.Invoke(fallbackSprite);
                yield break;
            }

            Texture2D tex = DownloadHandlerTexture.GetContent(request);
            if (tex == null)
            {
                onLoaded?.Invoke(fallbackSprite);
                yield break;
            }

            Sprite sprite = Sprite.Create(
                tex,
                new Rect(0, 0, tex.width, tex.height),
                new Vector2(0.5f, 0.5f)
            );
            onLoaded?.Invoke(sprite);
        }
    }
}
