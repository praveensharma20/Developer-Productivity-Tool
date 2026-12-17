# Productivity score ML demo

This prototype trains a regression model to estimate `Productivity_Score` from
work-pattern data. It filters the Kaggle data to software developer roles and
does not use employee IDs, demographics, or the `Burnout_Risk` label as inputs.
Treat its result as a demo estimate, not a judgment of an individual developer.

## Dataset

Download the **Work Productivity and Burnout Risk Dataset** from Kaggle:

<https://www.kaggle.com/datasets/shree0910/work-productivity-and-burnout-risk-dataset>

Save the CSV as `ml-service/datasets/work_productivity.csv`. Check Kaggle's
current dataset license before sharing the raw CSV or committing it to GitHub.

The training script expects these columns:

- `Job_Role`
- `Experience_Years`
- `Company_Size`
- `Work_Hours_Per_Day`
- `Meetings_Per_Day`
- `Internet_Speed_Mbps`
- `Work_Environment`
- `Productivity_Score`

## Train

From the repository root, activate the `ml-service` virtual environment and run:

```bash
python ml-service/training/train_productivity_score.py
```

The script filters to software-related roles, splits the data into training and
test sets, trains a Random Forest regression pipeline, and reports MAE, RMSE,
and R². It saves the model under `ml-service/trained_models/` and metrics under
`ml-service/evaluation/`.

## Predict

After training, call `predict_productivity_score` from
`ml-service/predictions/productivity_score.py` with all fields listed above
except `Productivity_Score`.
