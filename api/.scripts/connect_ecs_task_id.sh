#!/bin/bash

# Show Help
if [ -z "$1" ] || [ "$1" == "-h" ]; then
    echo "Usage: ./connect_ecs_task_id.sh <CLUSTER_NAME> <SERVICE_NAME> <CONTAINER_NAME>"
    echo
    echo "Examples:"
    echo "  ./connect_ecs_task_id.sh portalderepasse-DjangoECSCluster-develop develop-stack-ECSRepositoryStack-1BIGED4E5K9GT-DjangoService-IWr6zVHEhbTn DjangoContainer"
    echo "  ./connect_ecs_task_id.sh portalderepasse-DjangoECSCluster-staging staging-stack-ECSRepositoryStack-1TFW4OLLPAAOK-DjangoService-S8kMqLap40HS DjangoContainer"
    echo
    exit 0
fi

# Input parameters
CLUSTER_NAME=$1
SERVICE_NAME=$2
CONTAINER_NAME=$3

# Check if the required parameters are provided
if [ -z "$CLUSTER_NAME" ] || [ -z "$SERVICE_NAME" ] || [ -z "$CONTAINER_NAME" ]; then
    echo "Usage: connect_ecs_task_id.sh <CLUSTER_NAME> <SERVICE_NAME> <CONTAINER_NAME>"
    exit 1
fi

# Get the list of tasks for the given cluster and service
TASK_ARNS=$(aws ecs list-tasks --cluster $CLUSTER_NAME --service-name $SERVICE_NAME --query 'taskArns' --output text --region us-east-1 --profile portalderepasse)

# Extract the task IDs from the task ARNs
for TASK_ARN in $TASK_ARNS; do
    TASK_ID=${TASK_ARN##*/}
    echo $TASK_ID
    echo aws ecs execute-command --cluster $CLUSTER_NAME --task arn:aws:ecs:us-east-1:339712760119:task/$CLUSTER_NAME/$TASK_ID  --container $CONTAINER_NAME --interactive  --command "/bin/sh" --region us-east-1 --profile portalderepasse
    aws ecs execute-command --cluster $CLUSTER_NAME --task arn:aws:ecs:us-east-1:339712760119:task/$CLUSTER_NAME/$TASK_ID  --container $CONTAINER_NAME --interactive  --command "/bin/sh" --region us-east-1 --profile portalderepasse
    break
done
