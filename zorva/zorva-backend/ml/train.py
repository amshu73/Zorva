from ml.gigscore_model import train_or_load_model


if __name__ == "__main__":
    _, score = train_or_load_model()
    print(f"Model ready. Accuracy: {score:.3f}")
