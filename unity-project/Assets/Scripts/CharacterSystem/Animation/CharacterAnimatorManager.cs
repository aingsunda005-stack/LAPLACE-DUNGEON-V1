using UnityEngine;

namespace Laplace.Game.CharacterSystem.Animation
{
    [DisallowMultipleComponent]
    public sealed class CharacterAnimatorManager : MonoBehaviour
    {
        public void AssignAnimatorController(Animator animator, RuntimeAnimatorController controller)
        {
            if (animator == null || controller == null) return;
            if (animator.runtimeAnimatorController != controller)
            {
                animator.runtimeAnimatorController = controller;
            }
            animator.cullingMode = AnimatorCullingMode.CullUpdateTransforms;
            animator.Rebind();
        }
    }
}
