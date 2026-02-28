#dataset for model: https://www.kaggle.com/datasets/fedesoriano/stroke-prediction-dataset

import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score, confusion_matrix, roc_auc_score, roc_curve, precision_score, recall_score, f1_score, auc, precision_recall_curve, average_precision_score
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns
import joblib
import numpy as np

def load_data():
    df = pd.read_csv('../../datasets/stroke_disease_dataset.csv')
    return df
def preprocess_data(df):
    if 'id' in df.columns:
        df = df.drop(columns=['id'])

    df['bmi'] = df['bmi'].replace('N/A', np.nan)
    df['bmi'] = df['bmi'].astype(float)
    df['bmi'].fillna(df['bmi'].mean(), inplace=True)
    y = df['stroke']
    X = df.drop(columns=['stroke'])
    X = pd.get_dummies(X, drop_first=True)
    feature_names = X.columns.tolist()
    joblib.dump(feature_names, "../../models/stroke_feature_names.joblib")
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    return X_train, X_test, y_train, y_test

def train_model(X_train, y_train):
    from sklearn.ensemble import RandomForestClassifier
    model = RandomForestClassifier(n_estimators=100, random_state=42,class_weight='balanced',  min_samples_leaf=5)
    print("Training model...")
    model.fit(X_train, y_train)
    return model

def plot_confusion_matrix(y_test, y_pred, filename='../../results/plots/stroke_disease/confusion_matrix.png'):
    cm = confusion_matrix(y_test, y_pred)
    plt.figure(figsize=(6,4))
    sns.heatmap(cm, annot=True, fmt='d', cmap='Blues')
    plt.xlabel('Predicted')
    plt.ylabel('Actual')
    plt.title('Confusion Matrix')
    plt.tight_layout()
    plt.savefig(filename)
    plt.close()

def plot_roc_curve(y_test, y_prob, filename='../../results/plots/stroke_disease/roc_curve.png'):
    fpr, tpr, _ = roc_curve(y_test, y_prob)
    roc_auc = auc(fpr, tpr)
    plt.figure(figsize=(6,4))
    plt.plot(fpr, tpr, color='darkorange', lw=2, label=f'ROC curve (AUC = {roc_auc:.2f})')
    plt.plot([0,1],[0,1], color='navy', lw=2, linestyle='--')
    plt.xlabel('False Positive Rate')
    plt.ylabel('True Positive Rate')
    plt.title('Receiver Operating Characteristic (ROC)')
    plt.legend(loc='lower right')
    plt.tight_layout()
    plt.savefig(filename)
    plt.close()

def plot_precision_recall_curve(y_test, y_prob, filename='../../results/plots/stroke_disease/precision_recall_curve.png'):
    precision, recall, _ = precision_recall_curve(y_test, y_prob)
    ap_score = average_precision_score(y_test, y_prob)
    plt.figure(figsize=(6,4))
    plt.plot(recall, precision, color='purple', lw=2, label=f'AP = {ap_score:.2f}')
    plt.xlabel('Recall')
    plt.ylabel('Precision')
    plt.title('Precision-Recall Curve')
    plt.legend(loc='lower left')
    plt.tight_layout()
    plt.savefig(filename)
    plt.close()

def plot_accuracy_by_trees(X_train, y_train, X_test, y_test, max_trees=200, filename='../../results/plots/stroke_disease/accuracy_vs_trees.png'):
    from sklearn.ensemble import RandomForestClassifier
    accuracies = []
    tree_range = range(10, max_trees+1, 10)
    for n in tree_range:
        model = RandomForestClassifier(n_estimators=n, random_state=42)
        model.fit(X_train, y_train)
        y_pred = model.predict(X_test)
        acc = accuracy_score(y_test, y_pred)
        accuracies.append(acc)
    plt.figure(figsize=(6,4))
    plt.plot(tree_range, accuracies, marker='o')
    plt.xlabel('Number of Trees')
    plt.ylabel('Accuracy')
    plt.title('Accuracy vs Number of Trees')
    plt.grid(True)
    plt.tight_layout()
    plt.savefig(filename)
    plt.close()

def plot_feature_importance(model, X_train, filename='../../results/plots/stroke_disease/feature_importance.png'):
    importances = model.feature_importances_
    indices = np.argsort(importances)[::-1]
    features = X_train.columns
    
    plt.figure(figsize=(8,6))
    plt.bar(range(len(features)), importances[indices], align='center')
    plt.xticks(range(len(features)), [features[i] for i in indices], rotation=45, ha='right')
    plt.title("Feature Importances")
    plt.tight_layout()
    plt.savefig(filename)
    plt.close()

def evaluate_model(model, X_test, y_test):
    y_prob = model.predict_proba(X_test)[:, 1]
    y_pred = (y_prob > 0.25).astype(int)
    print("Classification Report:\n", classification_report(y_test, y_pred))
    print("Accuracy:", accuracy_score(y_test, y_pred))
    print("Confusion Matrix:\n", confusion_matrix(y_test, y_pred))
    print("ROC AUC Score:", roc_auc_score(y_test, y_prob))
    print("Precision:", precision_score(y_test, y_pred))
    print("Recall:", recall_score(y_test, y_pred))
    print("F1 Score:", f1_score(y_test, y_pred))
    
    plot_confusion_matrix(y_test, y_pred)
    plot_roc_curve(y_test, y_prob)
    plot_precision_recall_curve(y_test, y_prob)
    plot_accuracy_by_trees(X_train, y_train, X_test, y_test)
    plot_feature_importance(model, X_train)

def save_model(model, filename='stroke_model.joblib'):
    joblib.dump(model, filename)


if __name__ == "__main__":
    data = load_data()
    X_train, X_test, y_train, y_test = preprocess_data(data)
    model = train_model(X_train, y_train)
    evaluate_model(model, X_test, y_test)
    save_model(model)