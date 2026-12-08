# From lesson 'dl-rl-policy' (dl). Code status: Python executed 2026-12-04 (examples/rl-policy/rl_policy.py, standard library only; sampled REINFORCE and an actor-critic step added that day); the Stable-Baselines3 PPO sketch was not run; no neural policy was trained and Stable-Baselines3 was not run; the C# version prints the same output
import gymnasium as gym
from stable_baselines3 import PPO

env = gym.make("CartPole-v1")
model = PPO("MlpPolicy", env, verbose=1)       # documented defaults include clip_range=0.2, n_steps=2048, n_epochs=10
model.learn(total_timesteps=50_000)
model.save("ppo_cartpole")

obs, info = env.reset(seed=0)
action, _ = model.predict(obs, deterministic=True)
print("first action:", action)
