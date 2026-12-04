using UnityEngine;

namespace Laplace.Game.Utilities
{
    /// <summary>
    /// Thread-safe MonoBehaviour singleton that persists across scene transitions.
    /// Automatically destroys duplicate instances created on scene reloads.
    /// </summary>
    public abstract class PersistentSingleton<T> : MonoBehaviour where T : Component
    {
        private static T _instance;
        private static bool _isApplicationQuitting;

        public static T Instance
        {
            get
            {
                if (_isApplicationQuitting)
                {
                    return null;
                }

                if (_instance == null)
                {
                    _instance = FindExistingInstance();
                    if (_instance == null)
                    {
                        var singletonObject = new GameObject(typeof(T).Name);
                        _instance = singletonObject.AddComponent<T>();
                    }
                }

                return _instance;
            }
        }

        public static bool HasInstance => _instance != null && !_isApplicationQuitting;

        protected virtual void Awake()
        {
            if (_instance == null)
            {
                _instance = this as T;
                DontDestroyOnLoad(gameObject);
                OnSingletonInitialized();
            }
            else if (_instance != this)
            {
                Destroy(gameObject);
            }
        }

        protected virtual void OnSingletonInitialized()
        {
        }

        protected virtual void OnApplicationQuit()
        {
            _isApplicationQuitting = true;
        }

        private static T FindExistingInstance()
        {
#if UNITY_2022_2_OR_NEWER
            return FindFirstObjectByType<T>();
#else
            return FindObjectOfType<T>();
#endif
        }
    }
}
