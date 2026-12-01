import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset


class AttentionHeaderNet(nn.Module):
    """Attention-Based Neural Network (ABNN) with per-feature soft attention weights."""

    def __init__(self, num_features: int, num_classes: int = 4):
        super().__init__()
        self.attn = nn.Sequential(
            nn.Linear(num_features, num_features),
            nn.Tanh(),
            nn.Linear(num_features, num_features),
            nn.Softmax(dim=-1),
        )
        self.classifier = nn.Sequential(
            nn.Linear(num_features, 64),
            nn.ReLU(),
            nn.Dropout(0.15),
            nn.Linear(64, 32),
            nn.ReLU(),
            nn.Linear(32, num_classes),
        )

    def forward(self, x: torch.Tensor):
        weights = self.attn(x)
        attended = x * weights
        logits = self.classifier(attended)
        return logits, weights


def train_abnn(X_train: np.ndarray, y_train: np.ndarray, epochs: int = 40, lr: float = 1e-3):
    torch.manual_seed(42)
    model = AttentionHeaderNet(X_train.shape[1], num_classes=4)
    optimizer = torch.optim.Adam(model.parameters(), lr=lr)
    criterion = nn.CrossEntropyLoss()

    ds = TensorDataset(
        torch.tensor(X_train, dtype=torch.float32),
        torch.tensor(y_train, dtype=torch.long),
    )
    loader = DataLoader(ds, batch_size=min(32, len(ds)), shuffle=True)

    model.train()
    for _ in range(epochs):
        for bx, by in loader:
            optimizer.zero_grad()
            logits, _ = model(bx)
            loss = criterion(logits, by)
            loss.backward()
            optimizer.step()

    model.eval()
    return model


def predict_abnn_proba(model: AttentionHeaderNet, X: np.ndarray):
    model.eval()
    with torch.no_grad():
        logits, weights = model(torch.tensor(X, dtype=torch.float32))
        probs = torch.softmax(logits, dim=-1).numpy()
        return probs, weights.numpy()
