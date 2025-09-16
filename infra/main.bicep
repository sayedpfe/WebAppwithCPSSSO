@description('Location for all resources')
param location string = resourceGroup().location

@description('Name of the web app')
param webAppName string = 'azure-entra-webapp-${uniqueString(resourceGroup().id)}'

@description('App Service Plan name')
param appServicePlanName string = 'asp-${webAppName}'

@description('App Service Plan SKU')
@allowed(['F1', 'D1', 'B1', 'B2', 'B3', 'S1', 'S2', 'S3', 'P1', 'P2', 'P3'])
param appServicePlanSku string = 'F1'

@description('Azure AD Client ID')
@secure()
param clientId string

@description('Azure AD Client Secret')
@secure()
param clientSecret string

@description('Azure AD Tenant ID')
param tenantId string

@description('Session Secret')
@secure()
param sessionSecret string

// App Service Plan
resource appServicePlan 'Microsoft.Web/serverfarms@2022-09-01' = {
  name: appServicePlanName
  location: location
  sku: {
    name: appServicePlanSku
    capacity: 1
  }
  properties: {
    reserved: false
  }
  tags: {
    Environment: 'Development'
    Application: 'Azure Entra ID Web App'
  }
}

// Web App
resource webApp 'Microsoft.Web/sites@2022-09-01' = {
  name: webAppName
  location: location
  properties: {
    serverFarmId: appServicePlan.id
    httpsOnly: true
    siteConfig: {
      nodeVersion: '18-lts'
      appSettings: [
        {
          name: 'CLIENT_ID'
          value: clientId
        }
        {
          name: 'CLIENT_SECRET'
          value: clientSecret
        }
        {
          name: 'TENANT_ID'
          value: tenantId
        }
        {
          name: 'REDIRECT_URI'
          value: 'https://${webAppName}.azurewebsites.net/auth/callback'
        }
        {
          name: 'POST_LOGOUT_REDIRECT_URI'
          value: 'https://${webAppName}.azurewebsites.net'
        }
        {
          name: 'SESSION_SECRET'
          value: sessionSecret
        }
        {
          name: 'NODE_ENV'
          value: 'production'
        }
        {
          name: 'WEBSITE_NODE_DEFAULT_VERSION'
          value: '~18'
        }
      ]
    }
  }
  tags: {
    Environment: 'Development'
    Application: 'Azure Entra ID Web App'
  }
}

// Output the web app URL
output webAppUrl string = 'https://${webApp.properties.defaultHostName}'
output webAppName string = webApp.name
